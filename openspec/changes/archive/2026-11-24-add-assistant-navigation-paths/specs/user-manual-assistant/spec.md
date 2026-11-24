## ADDED Requirements

### Requirement: Each section sent to the model carries its navigation path

Each manual section the backend sends to the provider SHALL carry the navigation path compiled for it,
in the language of the question, even when the text of the section does not mention it. A section
whose compiled path is empty SHALL be sent without one. The path SHALL come only from the compiled
manual, never from the client. Sections keep the permission filter of the requirement «The assistant
answers only from manual sections chosen by id».

#### Scenario: A screen section carries the path of its screen

- **WHEN** the backend sends the account section «Crear una cuenta» for a question in Spanish
- **THEN** that section reaches the provider with the path `Plataforma > IAM > Cuentas`

#### Scenario: A section added by a link carries its own path

- **WHEN** the backend adds a section of the common forms chapter because a key-value section links to it
- **THEN** the added section reaches the provider without a path
- **AND** the key-value section reaches it with the path `Plataforma > Herramientas > Clave-Valor`

#### Scenario: A shell control carries its full path

- **WHEN** the backend sends the section of the general chapter that explains the language control
- **THEN** that section reaches the provider with the path declared by its `nav:` marker

#### Scenario: The client cannot send a path

- **WHEN** a client sends a navigation path in the request payload
- **THEN** the path never reaches the provider: the GraphQL input declares no such field, and the ask
  flow reads only the section ids and takes every path from the compiled manual

### Requirement: The assistant states the navigation path when it sends the user somewhere

The shared system prompt SHALL instruct the model that, when its answer tells the user to go to a
screen or a control, it states the navigation path of the section that documents it, as given. The
instruction SHALL be part of the fixed prompt, so every question keeps the same cacheable prefix.

#### Scenario: Creating a service account

- **WHEN** a user asks in Spanish «¿Cómo creo una cuenta de servicio?» and the account section is sent
- **THEN** the answer states the path `Plataforma > IAM > Cuentas` in addition to the steps

#### Scenario: The prompt prefix stays fixed

- **WHEN** two questions with different sections are sent to the provider
- **THEN** both carry the same system prompt, including the navigation instruction
