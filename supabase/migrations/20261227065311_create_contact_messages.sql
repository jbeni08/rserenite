/*
# Table "contact_messages" : messages du formulaire de contact

1. Objet
- Stocke les demandes envoyées depuis le formulaire de contact du site RSErénité.
- Table unique, sans comptes utilisateurs (site vitrine sans connexion).

2. Nouvelle table
- `contact_messages`
  - `id` (uuid, clé primaire, généré automatiquement)
  - `name` (texte, nom de l'expéditeur)
  - `email` (texte, e-mail de réponse)
  - `company` (texte, entreprise, facultatif)
  - `phone` (texte, téléphone, facultatif)
  - `message` (texte, contenu de la demande)
  - `created_at` (horodatage de création)

3. Sécurité
- RLS activé sur `contact_messages`.
- `anon` + `authenticated` peuvent uniquement INSÉRER (visiteurs du site).
- Aucune lecture, modification ou suppression possible via le site public.
- Grants minimaux : INSERT sur la table pour `anon, authenticated`.
*/

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  company text,
  phone text,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON contact_messages FROM anon, authenticated;

GRANT INSERT (name, email, company, phone, message) ON contact_messages TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_contact_messages" ON contact_messages;
CREATE POLICY "anon_insert_contact_messages"
ON contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (true);