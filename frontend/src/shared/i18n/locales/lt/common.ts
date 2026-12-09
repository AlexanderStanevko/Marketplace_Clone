import type { TranslationResources } from '../resources.types';

export const common = {
  requests: {
    loading: 'Įkeliami prekyvietės duomenys…',
    retry: 'Bandyti dar kartą',
  },
  notFound: {
    title: 'Puslapis nerastas',
    documentTitle: 'Puslapis nerastas | {{brand}}',
    description: 'Šis adresas neatitinka jokio prekyvietės puslapio.',
    back: 'Grįžti į prekyvietę',
  },
  preferences: {
    title: 'Kalba ir valiuta',
    language: 'Kalba',
    currency: 'Rodoma valiuta',
    searchCurrency: 'Ieškoti valiutos',
    noCurrencies: 'Valiutų nerasta',
    apply: 'Taikyti nuostatas',
    notice: 'Apytikslės sumos pagal {{date}} ECB kursus. Atsiskaitoma eurais.',
    original: '{{original}} ({{estimate}})',
    approximate: '≈ {{amount}}',
  },
} satisfies TranslationResources['common'];
