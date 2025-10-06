# 🚀 Comment lancer le projet

## Étape préliminaire : Installation

```bash
cd mdm-system
npm install
```

---

## Partie 1 : Lancer les tests

```bash
npm run test
```

### Résultat attendu

```
Test Suites: 3 passed, 3 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        ~8s
```

**Les 8 tests couvrent** :
- 3 tests PIM (création produit, validation, événements)
- 3 tests DAM (upload média, formats, liaison automatique)
- 2 tests MDM Core (EventBus, orchestration inter-modules)

---

## Partie 2 : Lancer l'interface web

```bash
npm run dev
```

### Accès à l'interface

Ouvrir dans votre navigateur : **http://localhost:3000**

---

## 🔐 Comptes de connexion

### Administrateur
- **Username** : `admin`
- **Password** : `password`
- **Droits** : Création,, suppression

### Client
- **Username** : `client`
- **Password** : `password`
- **Droits** : Lecture seule

---

**URL de l'interface** : http://localhost:3000

---