import { Directive } from '@angular/core';

@Directive({
  selector: 'form[preventDefaultSubmit]',
  host: {
    '(submit)': '$event.preventDefault()',
  },
})
export class PreventDefaultSubmit {}
