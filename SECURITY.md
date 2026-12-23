# Sécurité

## Signaler une faille

N’ouvre pas de ticket public. Utilise [le signalement privé de GitHub](https://github.com/Bastian-Noel/cubolith/security/advisories/new) et décris ce que tu as trouvé, avec un exemple si possible.

## Version suivie

Seule la dernière version reçoit des corrections.

## Ce que fait la lib

cubolith n’envoie aucune donnée et ne contacte aucun serveur. Les textes de survol sont insérés comme du texte, jamais comme du HTML.

Les réglages qui contiennent du GLSL (`materiaux`, `effets`, `fond.motif.glsl`) sont compilés par la carte graphique : n’y mets pas un texte écrit par un visiteur.
