# Project memory

## Product intent & audience

- Site vitrine statique (HTML/CSS/JS, sans framework) avec une page Contact destinée aux visiteurs professionnels.
- Objectif du formulaire : recueillir des demandes à caractère ESG (nom, e-mail professionnel, entreprise, téléphone, message) — suggère une orientation conseil/ESG.

## Brand personality & voice

- Ton clair et rassurant en français ; messages d'erreur et de confirmation formulés simplement, orientés aide.

## Visual design & UX direction

- Le formulaire reprend les styles de formulaires existants de la feuille de style du site (cohérence visuelle, pas de nouveau design system).
- Layout responsive : le formulaire s'adapte aux mobiles.
- Patterns UX : validation côté client avant envoi (messages d'erreur explicites, ex. e-mail mal formé) ; après envoi réussi, le formulaire est remplacé par un message de remerciement incluant une alternative (écrire par e-mail classique).
- Les champs comportent des exemples/placeholder pour guider la saisie.
- Bon à conserver : privilégier la réutilisation des styles existants et des états explicites (erreur, confirmation) plutôt que d'introduire de nouveaux composants.

## Decisions, constraints & rationale

- Architecture : site statique, donc le formulaire est branché directement sur Supabase depuis la page cliente.
- Une table dédiée `contact`/messages a été créée en base (migration) avec sécurité RLS : insertion seule autorisée en anonyme, aucune lecture/modification externe.
- Les identifiants publics Supabase (URL projet + clé publique anonyme) ne sont pas présents localement : un fichier de configuration dédié a été créé avec des emplacements réservés, censés être injectés au déploiement. Tant qu'ils sont absents, le formulaire affiche un message invitant à contacter par e-mail au lieu d'envoyer.
- Ne jamais stocker de valeurs de secrets dans le code ou la mémoire ; seuls l'URL public et la clé anonyme sont attendus dans la config.

## Open questions & assumptions

- Hypothèse : les identifiants publics Supabase seront injectés automatiquement au déploiement — à vérifier.
- Confirmer que l'ancien bloc e-mail de la page Contact n'est plus nécessaire (il a été remplacé par le formulaire).
- Vérifier côté back-office qui consulte les messages reçus (aucune interface de lecture n'existe encore).