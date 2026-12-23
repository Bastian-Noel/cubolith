# Participer à cubolith

## Mettre en route

Il faut Node 20 ou plus récent.

```sh
git clone https://github.com/Bastian-Noel/cubolith.git
cd cubolith
npm install
npm run construire
npm run site
npm run servir
```

Le site s’ouvre sur http://127.0.0.1:8134/cubolith/. Relance `npm run site` après une modification.

Le rangement du code est décrit dans [l’architecture](docs/architecture.md).

## Avant de proposer une modification

```sh
npm run format
npm run verifier        # les types
npm test                # sans navigateur, quelques secondes
npm run test:navigateur # dans Chrome, avec une carte graphique
```

- Une demande de modification par sujet.
- Le code, les commentaires et la documentation sont en français simple.
- Une option nouvelle vient avec son type dans `src/api.ts`, un test et une ligne de documentation.
- Un effet ne dépend que de l’avancement du passage, jamais de l’heure.

Les images de la documentation se refont avec `npm run captures` (Chrome et ffmpeg), les schémas avec `npm run schemas`.

## Créer une version

1. Écris l’entrée de la version dans `CHANGELOG.md`, puis enregistre-la dans un commit.
2. `npm version minor` (ou `patch`) change le numéro et crée l’étiquette. La commande refuse si le journal n’a pas d’entrée.
3. `git push --follow-tags`, puis crée la version sur GitHub à partir de l’étiquette.

L’action [npm](.github/workflows/npm.yml) construit, teste et joint les fichiers minifiés à la version.

## Mettre en route l’envoi sur npm

À faire une seule fois, dans cet ordre, par la personne qui possède le paquet :

1. Envoie la version 0.5.0 depuis ton ordinateur : `npm login`, puis `npm publish`. Retire ensuite la phrase « pas encore sur npm » du `README.md`, de `docs/demarrer.md` et de `site/index.html`.
2. Sur GitHub, crée la version `v0.5.0` : l’étiquette se crée au même moment. Les fichiers minifiés s’y ajoutent tout seuls.
3. Juste avant la version suivante, sur npmjs.com, dans les réglages du paquet, ajoute un « Trusted Publisher » GitHub Actions : dépôt `Bastian-Noel/cubolith`, fichier `npm.yml`. Aucun jeton n’est à copier. npm annule ce réglage s’il n’a pas servi dans les deux jours.
4. Sur GitHub, crée la variable de dépôt `NPM_ACTIF` avec la valeur `oui` (Settings, Secrets and variables, Actions, Variables).

Dès cette version suivante, l’envoi est automatique et jsDelivr suit.
