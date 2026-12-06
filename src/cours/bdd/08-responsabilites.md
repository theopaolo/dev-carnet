---
title: "Les responsabilités"
order: 8
niveau: fondamental
publishedAt: "2026-12-08"
updatedAt: "2026-12-08"
---

# Les responsabilités

**Question du chapitre : qui sauvegarde, qui accède, qui efface, et combien cela coûte-t-il ?**

Choisir une base, c'est aussi accepter des responsabilités qui durent aussi longtemps que les données. Quelqu'un doit les sauvegarder et vérifier que la sauvegarde fonctionne. Quelqu'un doit décider qui peut les lire et les modifier. Quelqu'un doit les effacer quand elles n'ont plus de raison d'exister. Et tout cela a un coût, en argent, en temps et en ressources matérielles. Ce chapitre donne les questions à se poser pour chacune de ces responsabilités.

## Une base est un engagement dans le temps

Une base de données n'est jamais terminée comme une page web peut l'être. Tant qu'elle contient des données, elle demande du travail : appliquer les mises à jour de sécurité du moteur, surveiller l'espace disque, vérifier les sauvegardes, retirer les comptes des personnes qui quittent le projet.

Ce travail doit avoir un responsable nommé. Dans un projet étudiant, la question se pose souvent à la fin : le projet est rendu, l'équipe se sépare, et la base continue de tourner avec les données réelles de vrais utilisateurs, sans que personne ne s'en occupe. Prévoir dès le départ qui s'en charge, ou comment la base sera fermée, fait partie du choix.

## Sauvegarder selon la perte acceptable

Une politique de sauvegarde se décide à partir de deux durées.

La **perte maximale acceptable** est la quantité de travail qu'on accepte de perdre en cas de problème, mesurée en temps. On la désigne souvent par le sigle anglais RPO, pour *recovery point objective*. Avec une sauvegarde chaque nuit à 2 heures, un incident à 18 heures fait perdre les modifications des 16 dernières heures. Le calcul est le suivant : de 2 heures à 18 heures, il s'écoule 18 moins 2, soit 16 heures.

La **durée d'interruption acceptable** est le temps pendant lequel l'application peut rester arrêtée pendant la réparation. On la désigne par le sigle RTO, pour *recovery time objective*. Restaurer une base de quelques mégaoctets prend quelques secondes. Restaurer plusieurs centaines de gigaoctets peut prendre des heures.

Ces deux durées se négocient avec les personnes qui utilisent l'application. Pour l'Atelier, perdre une journée de contributions est gênant mais réparable. Pour une application de prise de rendez-vous médicaux, perdre une journée de rendez-vous peut avoir des conséquences graves.

Une règle répandue aide à placer les sauvegardes : la **règle 3-2-1**. On garde 3 copies des données, sur 2 supports différents, dont 1 hors du site principal. Une sauvegarde rangée sur le même serveur que la base disparaît avec lui en cas d'incendie, de panne du disque ou de rançongiciel.

La responsabilité la plus souvent oubliée est la restauration. Une sauvegarde n'a de valeur que si on sait la remettre en service. Planifie au moins un essai de restauration complet sur une base de test, et chronomètre-le : c'est la seule façon de connaître sa vraie durée d'interruption.

## Contrôler qui accède aux données

Le contrôle des accès répond à une question simple : qui peut lire quoi, et qui peut modifier quoi ? La règle de base s'appelle le **principe du moindre privilège** : chaque personne et chaque programme reçoit seulement les droits dont il a besoin.

Pour une base sur un serveur, ce principe se traduit en comptes séparés :

- **Le compte de l'application** peut lire et modifier les données, mais pas supprimer des tables ni changer la structure.
- **Le compte des migrations** peut modifier la structure. Il ne sert qu'au moment des déploiements.
- **Les comptes des personnes** qui consultent la base pour l'analyse ou le support sont nominatifs et, le plus souvent, limités à la lecture.

Trois erreurs reviennent souvent dans les projets :

- **Exposer la base sur Internet.** Une base qui accepte les connexions de n'importe quelle adresse reçoit des tentatives d'intrusion en permanence. Seuls les serveurs de l'application doivent pouvoir s'y connecter.
- **Écrire le mot de passe de la base dans le code.** Il finit dans l'historique Git, parfois public. Les secrets se gardent dans des variables d'environnement ou un gestionnaire de secrets.
- **Construire des requêtes en collant du texte saisi par l'utilisateur.** C'est la porte ouverte aux injections SQL. Le cours SQL et ORM explique comment [séparer le SQL et les valeurs avec les paramètres](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres).

Certaines architectures laissent le navigateur interroger la base presque directement, comme Supabase ou Firestore. Les droits ne peuvent alors plus reposer sur le code du serveur. Ils sont écrits dans la base elle-même, sous forme de règles par ligne : "un membre ne peut modifier que ses propres contributions". PostgreSQL appelle ce mécanisme la **sécurité au niveau des lignes**, en anglais *row-level security*. Une règle oubliée y rend une table entière lisible par tout le monde.

## Chiffrer les données

*Approfondissement*

Le chiffrement protège les données à deux moments. Le **chiffrement en transit** protège les échanges entre l'application et la base, avec le protocole TLS, comme pour un site en HTTPS. Il empêche qu'une personne qui observe le réseau lise les requêtes et les mots de passe. Le **chiffrement au repos** protège les fichiers de la base et des sauvegardes. Il empêche qu'une personne qui récupère un disque ou une sauvegarde volée les lise.

La plupart des bases gérées activent ces deux chiffrements par défaut. Pour une base qu'on administre soi-même, il faut les configurer. Le chiffrement au repos ne protège pas contre une personne qui obtient l'accès au compte de l'application : pour elle, les données apparaissent en clair. Les mots de passe des utilisateurs demandent un traitement à part : on ne les chiffre pas, on garde seulement leur empreinte, calculée avec un algorithme prévu pour cet usage comme Argon2id. Le cours d'architecture logicielle cite la [recommandation de l'OWASP](/architecture-logicielle/04-criteres/) à ce sujet.

## Effacer une donnée partout

Le RGPD impose de ne conserver les données personnelles que le temps nécessaire, et d'effacer les données d'une personne quand elle le demande, sauf obligation légale de les garder. Les factures, par exemple, se conservent dix ans en France au titre des pièces comptables. Le cours [RGPD](/rgpd/#quand-lutilisateur-clique-sur-supprimer-mon-compte) détaille ce qu'il faut faire de chaque donnée quand une personne supprime son compte.

La difficulté technique vient des copies. Effacer une ligne dans la base principale ne suffit pas : la donnée peut aussi se trouver dans un cache, dans les répliques, dans l'index de recherche, dans les journaux de l'application, dans les copies locales des navigateurs et dans les sauvegardes. Pour chaque copie, il faut savoir comment l'effacement l'atteint.

| Copie | Comment l'effacement l'atteint |
| --- | --- |
| Répliques | automatiquement, par la réplication |
| Cache | par invalidation, ou à l'expiration de la réponse |
| Index de recherche | par une suppression envoyée à l'index |
| Journaux de l'application | par une purge automatique après une durée fixée |
| Copies locales des navigateurs | par la synchronisation, au prochain passage de l'appareil |
| Sauvegardes | à leur expiration, et en effaçant de nouveau la personne si une sauvegarde est restaurée |

Les sauvegardes posent un cas particulier, puisqu'on ne modifie pas une sauvegarde déjà faite. La façon de procéder doit être décidée et écrite : combien de temps les sauvegardes sont gardées, et comment on efface à nouveau les comptes supprimés après une restauration.

Une pratique courante consiste à ajouter une colonne `deleted_at` et à masquer les lignes marquées, sans les effacer. Cette **suppression logique** permet d'annuler une erreur, mais la donnée reste dans la base. Pour des données personnelles, elle doit être suivie d'un effacement réel après un délai fixé.

## Estimer le coût

Le coût d'une base ne se limite pas à la facture de l'hébergeur. Il comprend quatre parts :

1. **L'hébergement** : la machine ou le service, facturé au mois.
2. **Le stockage** : les données, leurs index, leurs répliques et leurs sauvegardes.
3. **Les transferts** : certains fournisseurs facturent les données qui sortent de leur centre de données.
4. **Le temps humain** : l'administration, les mises à jour, les incidents. C'est souvent la part la plus importante pour une petite équipe.

Le temps humain se calcule comme le reste. Si la base demande deux heures de maintenance par mois, cela fait 2 fois 12, soit 24 heures par an, sans compter les incidents. Une base gérée qui coûte plus cher chaque mois peut revenir moins cher au total si elle supprime ces heures.

Les copies multiplient aussi le stockage. Prenons une base de 10 gigaoctets, avec 2 répliques et 30 sauvegardes complètes quotidiennes. La base et ses répliques occupent 3 fois 10, soit 30 gigaoctets. Les sauvegardes occupent 30 fois 10, soit 300 gigaoctets. Le total atteint 330 gigaoctets, 33 fois le volume de départ. Des sauvegardes **incrémentales**, qui ne gardent que les changements depuis la sauvegarde précédente, réduisent fortement ce total.

Ce volume a aussi un coût matériel. Chaque gigaoctet stocké occupe des disques qui ont été fabriqués, qui consomment de l'électricité et qu'il faudra remplacer. Garder seulement les données utiles, fixer des durées de conservation et choisir le nombre de copies selon le besoin réel réduit à la fois la facture, l'empreinte matérielle et les risques pour les données personnelles.

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire.

1. Fixe sa perte maximale acceptable et sa durée d'interruption acceptable. Justifie chaque durée par une conséquence concrète pour les personnes qui l'utilisent.
2. Décris sa politique de sauvegarde avec la règle 3-2-1.
3. Liste les comptes qui accèdent à la base et les droits de chacun.
4. Choisis une donnée personnelle et indique, pour chaque copie, comment son effacement l'atteint.

## À retenir

1. Une base demande une personne responsable pendant toute sa vie, y compris pour sa fermeture à la fin du projet.
2. Une politique de sauvegarde part de la perte acceptable et de la durée d'interruption acceptable, et n'a de valeur qu'une fois la restauration essayée.
3. Effacer une donnée personnelle demande de savoir comment l'effacement atteint chaque copie, des répliques jusqu'aux sauvegardes.
