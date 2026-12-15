export const servicePages = [
  {
    "slug": "website-ontwikkeling",
    "name": "Websiteontwikkeling",
    "title": "Een website die helder maakt wat je doet",
    "summary": "Voor starters die online gevonden willen worden en bedrijven waarvan de huidige site niet meer klopt met hun aanbod.",
    "scope": [
      "Structuur en ontwerp voor de pagina’s die je klanten nodig hebben.",
      "Een website die werkt op mobiel, met duidelijke contactmogelijkheden.",
      "Een technische basis voor vindbaarheid, zonder beloftes over zoekposities."
    ],
    "example": "Een installateur die vooral via mond-tot-mondreclame werkt, kan starten met een dienstenoverzicht, enkele projectfoto’s en één duidelijke manier om een offerte te vragen.",
    "cost": "Het aantal pagina’s, de beschikbare teksten en beelden, extra talen en koppelingen bepalen de prijs. Onderhoud en latere uitbreidingen kunnen we apart opnemen.",
    "prompt": "Ik wil graag een nieuwe website of mijn bestaande site vernieuwen."
  },
  {
    "slug": "logo-en-branding",
    "name": "Logo en branding",
    "title": "Een merk dat op elk kanaal herkenbaar blijft",
    "summary": "Voor een nieuwe onderneming die een visuele basis zoekt of een bestaand bedrijf dat verschillende stijlen wil samenbrengen.",
    "scope": [
      "Een logo en varianten voor lichte en donkere achtergronden.",
      "Een samenhangend kleurenpalet en typografie.",
      "Praktische richtlijnen voor gebruik op je website en andere kanalen."
    ],
    "example": "Een zelfstandige die dezelfde uitstraling wil op de website, offertes en sociale media hoeft niet overal opnieuw te ontwerpen: een vaste set logo’s, kleuren en lettertypes geeft houvast.",
    "cost": "De bestaande merkidentiteit, het aantal toepassingen en de gewenste uitwerking bepalen de prijs. We spreken vooraf af welke bestanden en richtlijnen je nodig hebt.",
    "prompt": "Ik wil graag mijn logo of visuele identiteit bespreken."
  },
  {
    "slug": "digitale-strategie",
    "name": "Digitale strategie",
    "title": "Weet welke digitale investering eerst komt",
    "summary": "Voor ondernemers die twijfelen tussen een nieuwe site, betere vindbaarheid of het automatiseren van terugkerend werk.",
    "scope": [
      "Je huidige kanalen en het voornaamste knelpunt in kaart brengen.",
      "Opties afwegen op basis van haalbaarheid en wat ze jou opleveren.",
      "Een volgorde afspreken: wat nu aanpakken, wat later en wat beter niet."
    ],
    "example": "Als aanvragen via mail blijven liggen, kan een eenvoudiger formulier met duidelijke opvolging nuttiger zijn dan meteen een nieuwe website bouwen.",
    "cost": "De prijs hangt vooral af van het aantal kanalen of processen dat we bekijken en hoeveel uitwerking je verwacht na het gesprek.",
    "prompt": "Ik wil graag bespreken welke digitale verbeteringen ik het best eerst aanpak."
  }
] as const;

export function findServicePage(slug: string | string[] | undefined) {
  return typeof slug === 'string' ? servicePages.find((service) => service.slug === slug) : undefined;
}
