# OVO Energy

Fournisseur OVO Energy (Royaume-Uni) : consommation et coûts quotidiens d'électricité et de gaz.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **OVO Energy** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez votre **identifiant** (e-mail) et votre **mot de passe** OVO Energy (ceux de my.ovoenergy.com). Le numéro de compte est facultatif : laissez-le vide pour utiliser le premier compte de votre connexion. **Tester la connexion** vérifie le tout. L'intervalle de rafraîchissement est de 30 minutes par défaut. Seuls les clients d'OVO Energy au Royaume-Uni (pays GB) peuvent l'utiliser ; l'intégration passe par le cloud OVO.

## Utilisation

Deux appareils sont découverts : **OVO electricity** et **OVO gas**. Chacun porte la dernière consommation quotidienne (kWh) et le coût quotidien (£). OVO publie ses chiffres avec un ou deux jours de retard : les valeurs sont celles du dernier jour disponible.

## Scènes et tableaux de bord

- Déclencheur **Nouvelles données de consommation** : se déclenche quand OVO publie un nouveau relevé quotidien (filtre par énergie ; variables : fuel, consumption, cost, date). Pas de déclenchement pour le premier relevé après un redémarrage.
- Action de scène **Rafraîchir la consommation OVO** : lit OVO tout de suite ; sorties : kWh et coût de l'électricité et du gaz, et si des données sont arrivées.
- Widget **Consommation OVO** : tuiles de consommation et de coût pour les deux énergies, et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-ovo-energy/issues). Cette intégration n'est pas affiliée à OVO Energy.
