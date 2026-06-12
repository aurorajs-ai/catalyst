/**
 * Preload que materializa los getters perezosos de chalk 4.
 *
 * Por qué existe: chalk 4 define sus estilos (reset, cyan, ...) como getters
 * en la cadena de prototipos; el `__importStar` de tslib solo copia
 * propiedades propias, así que el namespace que recibe @nx/workspace queda
 * sin estilos y `output.js` revienta con:
 *   "Cannot read properties of undefined (reading 'inverse')"
 * Solo ocurre con `ng g` (Angular CLI): el CLI de `nx` calienta chalk antes.
 * El bug persiste en @nx/workspace 22.7.5 y 23.0.0-rc.3 (verificado 2026-06).
 *
 * chalk no es resoluble desde la raíz ni desde frontend/ (vive solo en el
 * almacén virtual .pnpm como dependencia transitiva de @nx/workspace), así
 * que se escanea .pnpm y se calienta cada copia de chalk 4 encontrada.
 *
 * Uso (desde frontend/):
 *   NODE_OPTIONS="--require ../scripts/chalk-warm.cjs" pnpm exec ng g @spartan-ng/cli:<generator>
 */
const fs = require('fs');
const path = require('path');

const pnpmStore = path.join(__dirname, '..', 'node_modules', '.pnpm');

let entries = [];
try {
    entries = fs.readdirSync(pnpmStore).filter(name => name.startsWith('chalk@4'));
} catch {
    // Sin almacén .pnpm no hay nada que calentar; no romper el comando anfitrión.
}

for (const entry of entries) {
    let chalk;
    try {
        chalk = require(path.join(pnpmStore, entry, 'node_modules', 'chalk'));
    } catch {
        continue;
    }
    for (const target of [chalk, chalk.stderr].filter(Boolean)) {
        let proto = Object.getPrototypeOf(target);
        while (proto && proto !== Function.prototype && proto !== Object.prototype) {
            for (const key of Object.getOwnPropertyNames(proto)) {
                const desc = Object.getOwnPropertyDescriptor(proto, key);
                if (desc && desc.get) {
                    try { void target[key]; } catch { /* ignorar estilos que fallen */ }
                }
            }
            proto = Object.getPrototypeOf(proto);
        }
    }
}
