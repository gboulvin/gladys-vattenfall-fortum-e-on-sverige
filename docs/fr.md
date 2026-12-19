# Vattenfall

Prix spot de l'électricité en Suède (Vattenfall, Fortum, E.ON Sverige et autres contrats spot).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Vattenfall** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et choisissez votre **zone d'enchères** (SE1 Luleå, SE2 Sundsvall, SE3 Stockholm, SE4 Malmö : elle figure sur votre facture), la **devise** (SEK ou EUR) et l'intervalle de rafraîchissement. Les prix viennent des données publiques Nord Pool du lendemain publiées par elprisetjustnu.se : ni compte ni clé d'API. Le bouton **Tester le fournisseur de prix** vérifie la connexion. Le service est uniquement en ligne et couvre la Suède.

## Appareils

L'appareil **Prix spot** a quatre capteurs : prix actuel, moyenne, prix le plus bas et le plus haut du jour, en SEK/kWh (ou EUR/kWh). Ce sont les prix spot bruts, sans la marge de votre fournisseur, les taxes ni le tarif réseau. Ajoutez l'appareil depuis l'onglet Découverte.

## Scènes et tableaux de bord

**Déclencheurs** : _Prix spot modifié_ (chaque nouvelle période de 15 minutes ou d'une heure, variables `price` et `average`) et _Période la moins chère du jour commencée_, filtrables par zone.

**Actions** : _Actualiser les prix spot_ (sorties `price`, `average_price`, `is_cheap`) et _Trouver la période la moins chère_ (durée en heures ; sorties `found`, `start`, `starts_in_minutes`, `average_price`), pour lancer un lave-vaisselle ou une charge de voiture au meilleur moment.

**Widget** : _Prix spot_ affiche le prix actuel en direct, son niveau (bas, normal, élevé), la moyenne du jour, les périodes la moins et la plus chère, et un bouton d'actualisation.

## Utilisation

Utilisez l'appareil dans vos tableaux de bord, graphiques et scènes, par exemple « quand la période la moins chère commence, allumer le chauffe-eau ».

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/issues).
