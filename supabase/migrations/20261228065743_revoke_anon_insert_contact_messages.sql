/*
# Fermeture de l'accès direct au formulaire (insertion anonyme supprimée)

1. Objet
- Le formulaire du site n'écrit plus directement dans la base : il passe désormais
  par la fonction serveur `contact-notification`, qui utilise la clé de service.
- On supprime donc toute possibilité d'insertion pour les rôles externes
  (`anon`, `authenticated`) afin qu'aucun visiteur ne puisse écrire en direct.

2. Changements de sécurité
- Suppression de la politique d'insertion anonyme `anon_insert_contact_messages`.
- Révocation de tous les privilèges sur `contact_messages` pour `anon` et `authenticated`.
- La table garde le RLS activé : seule la fonction serveur (clé de service, qui
  contourne le RLS) peut insérer, après nettoyage et validation des données.
- Aucune lecture, modification ou suppression externe n'est possible.

3. Notes
- L'e-mail de notification au propriétaire continue de fonctionner : la fonction
  serveur n'utilise pas les rôles externes.
*/

DROP POLICY IF EXISTS "anon_insert_contact_messages" ON contact_messages;
REVOKE ALL ON contact_messages FROM anon, authenticated;
REVOKE INSERT (name, email, company, phone, message) ON contact_messages FROM anon, authenticated;

GRANT INSERT (name, email, company, phone, message) ON contact_messages TO service_role;