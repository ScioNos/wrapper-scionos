# Wrapper-ScioNos v8.1.1

## Correctifs RouterLab

- Les stratégies Open Source et Special utilisent le modèle RouterLab `deepseek-v4.1-flash-1017` ; le catalogue du service `llm` conserve son identifiant précédent.
- Les profils Claude Desktop existants sont actualisés lors du démarrage du proxy.
- Les tests d’intégration Claude Code couvrent les routes Open Source/Fable et Special/Haiku.

## Installation

Node.js 24.x est requis. Depuis npm :

```bash
npx wrapper-scionos@8.1.1 --lang fr
```

Ou avec l’archive et son fichier SHA-256 joints à la release :

```bash
npx --prefix . --yes --package ./wrapper-scionos-8.1.1.tgz wrapper-scionos --lang fr
```

[Paquet npm 8.1.1](https://www.npmjs.com/package/wrapper-scionos/v/8.1.1) · [PR nº 2](https://github.com/ScioNos/wrapper-scionos/pull/2) · [CI du commit de fusion](https://github.com/ScioNos/wrapper-scionos/actions/runs/48365799943)
