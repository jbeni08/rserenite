# Project memory

## Product intent & audience

- Site vitrine statique (HTML/CSS/JS, sans framework) avec une page Contact destinée aux visiteurs professionnels.
- Le formulaire recueille des demandes à caractère ESG (nom, e-mail professionnel, entreprise, téléphone, message) — orientation conseil/ESG.
- Les soumissions doivent être notifiées par e-mail au propriétaire du site (adresse fournie dans la demande, ne pas la stocker en mémoire).

## Brand personality & voice

- Ton clair et rassurant en français ; messages d'erreur et de confirmation formulés simplement, orientés aide.

## Visual design & UX direction

- Le formulaire reprend les styles existants de la feuille de style du site (cohérence visuelle, pas de nouveau design system).
- Layout responsive : le formulaire s'adapte aux mobiles.
- Patterns UX : validation côté client avant envoi (messages d'erreur explicites) ; après succès, le formulaire est remplacé par un message de remerciement incluant une alternative (écrire par e-mail classique).
- Champs avec placeholders pour guider la saisie.
- À conserver : réutiliser les styles existants et des états explicites (erreur, confirmation) plutôt que d'introduire de nouveaux composants.

## Decisions, constraints & rationale

- Architecture : site statique branché sur Supabase depuis la page cliente ; table dédiée `contact_messages` avec RLS.
- Évolution : le formulaire appelle une Edge Function Supabase (au lieu d'écrire directement en base) qui enregistre le message puis envoie un e-mail de notification au propriétaire (nom, e-mail du visiteur en Reply-To, entreprise, téléphone, message).
- Sécurité durcie (décision du propriétaire) : la politique d'insertion anonyme a été supprimée et tous les droits (`anon`, `authenticated`) révoqués sur la table — plus aucun accès direct depuis le client. Seule la fonction serveur (clé de service, côté serveur uniquement) peut insérer. Vérifié et validé.
- Robustesse côté fonction : nettoyage et limitation de taille des données, restriction d'origine à la requête ; si l'envoi d'e-mail échoue, le message reste enregistré en base.
- L'envoi réel d'e-mails nécessite un compte Resend avec sa clé stockée dans le secrets Supabase — clé non encore configurée (ne jamais stocker de secrets dans le code ou la mémoire).
- URL projet Supabase + clé publique anonyme : absentes localement, config dédiée avec emplacements réservés, censés être injectés au déploiement. Tant qu'ils manquent, le formulaire affiche l'invitation à écrire par e-mail.

## Open questions & assumptions

- Clé de l'API d'envoi d'e-mails (Resend) non encore ajoutée : les messages sont enregistrés mais pas notifiés tant que ce n'est pas fait.
- Vérifier le test du formulaire sur la version publiée (injection de l'URL/clé publique, réception des e-mails).
- Confirmer que l'ancien bloc e-mail de la page Contact n'est plus nécessaire.
- Aucune interface de lecture des messages en base n'existe encore — à déterminer.