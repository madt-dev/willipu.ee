# Veebilehe hooldus

## Taastamine
Enne 2027-01-01 optimeerimist tehtud varukoopia: GitHubi haru `backup/pre-optimization-2027-01-01`, commit `d020755031b27ccd8065565953d7581ade204d05`. Haru sisaldab kõiki algseid faile, pilte ja lukustatud sõltuvusi. Vajadusel taastada vastava versiooni failid uue commitina main-harus (või teha optimeerimise commitile `git revert`), mitte kustutada ajalugu. GitHub Pages avaldab main-haru buildi automaatselt.

## Build
`npm ci && npm run build` genereerib originaalfotodest versioonitud WebP pildid (400/800/1600 px), kasutades sharp-i; originaalid jäävad alles. Fontsource'i fondid on lokaalsed. Build genereerib seitse HTML-keeleversiooni koos kanoonilise URL-i, hreflang'i ning sitemapiga. GitHub Pages määrab HTTP cache-control päise ise; piltidel ja Vite koodifailidel on versioonitud failinimed.

## Hooaeg
`src/season.js` kasutab avaldatud 2027. aasta avamiskuupäeva (1. aprill kell 00.00 Eesti aja järgi). Lehe käitumine lülitub automaatselt; ajastatud Pages build uuendab ka staatilise HTML-i. Kui lahtiolekuplaan muutub, muuta kuupäeva ning kinnitada uus hooajaplaan. Järvele registreerimise link säilib ka suvevaates kontaktide juures.

## GA4
Nõusoleku korral saadab leht olemasolevale GA4 mõõtmis-ID-le sündmused `booking_click`, `phone_click`, `email_click` koos keeleparameetriga. Need mõõdavad klikke, mitte tegelikult lõpule viidud broneeringuid ega kõnesid. Google Analyticsi administraator peab soovitud sündmused võtmesündmustena märkima ja vajadusel `language` sündmuseparameetri kohandatud dimensioonina lisama. 
