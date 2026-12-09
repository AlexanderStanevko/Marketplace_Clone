import type { TranslationResources } from '../resources.types';

export const search = {
  landmark: 'Paieška prekyvietėje',
  label: 'Paieška',
  placeholder: 'Žaidimai, dovanų kortelės ir kita',
  clear: 'Išvalyti paiešką',
  invalid: 'Įveskite tinkamą paieškos tekstą iki {{count}} simbolių.',
  loading: 'Ieškoma prekių…',
  empty: 'Atitinkančių pasiūlymų nerasta.',
  count_one: '{{count}} pasiūlymas',
  count_few: '{{count}} pasiūlymai',
  count_many: '{{count}} pasiūlymo',
  count_other: '{{count}} pasiūlymų',
  list: 'Siūlomos prekės',
  retry: 'Bandyti dar kartą',
  viewAll: 'Rodyti visus rezultatus',
} satisfies TranslationResources['search'];
