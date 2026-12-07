---
title: "Les responsabilités"
order: 8
niveau: fondamental
publishedAt: "2026-12-08"
updatedAt: "2026-12-08"
---

# Les responsabilités

**Question du chapitre : qui sauvegarde, qui accède, qui efface, et combien cela coûte-t-il ?**

Choisir une base de données, c'est aussi accepter un travail qui dure tant que les données existent. Il faut les sauvegarder et vérifier qu'on sait les restaurer, contrôler qui peut les lire ou les modifier, et les effacer quand elles n'ont plus lieu d'être. Tout cela représente un coût en argent, en temps et en ressources matérielles. Ce chapitre passe en revue les questions à se poser pour chacune de ces responsabilités.

## Une base est un engagement dans le temps

Une base de données n'est jamais vraiment terminée, contrairement à une simple page web. Tant qu'elle contient des données, elle demande un suivi régulier : appliquer les mises à jour de sécurité du moteur, surveiller l'espace disque, vérifier les sauvegardes et retirer les comptes des personnes qui quittent le projet.

Il faut donc désigner une personne responsable de ce suivi. Dans un projet étudiant, le problème apparaît souvent à la fin : le projet est rendu, l'équipe se sépare, et la base continue de tourner avec les données de vrais utilisateurs sans que personne ne s'en occupe. Prévoir dès le départ qui s'en charge, ou comment on fermera la base à la fin, fait partie du choix.

## Sauvegarder selon la perte acceptable

Une politique de sauvegarde se décide à partir de deux durées.

La **perte maximale acceptable** (souvent appelée RPO, pour *recovery point objective*) indique combien de temps de travail on accepte de perdre en cas de panne. Par exemple, si la base est sauvegardée chaque nuit à 2 heures et qu'un incident survient à 18 heures, on perd jusqu'à 16 heures de modifications.

La **durée d'interruption acceptable** (RTO, pour *recovery time objective*) correspond au temps maximal pendant lequel l'application peut rester indisponible le temps de réparer la panne. Restaurer une base de quelques mégaoctets ne prend que quelques secondes, alors que plusieurs centaines de gigaoctets peuvent demander plusieurs heures.

Ces deux durées se négocient avec les personnes qui utilisent l'application. Pour La Fabrique, perdre une journée de contributions est gênant mais rattrapable. En revanche, pour une application de prise de rendez-vous médicaux, perdre une journée de créneaux peut avoir des conséquences graves.

Pour répartir ces sauvegardes, on applique souvent la **règle 3-2-1** : garder 3 copies des données, sur 2 supports différents, dont au moins 1 hors du site principal. Une sauvegarde rangée sur le même serveur que la base ne protège pas grand-chose, car elle disparaît avec lui en cas de panne de disque, d'incendie ou de rançongiciel.

Reste un point que beaucoup d'équipes oublient : la restauration. Une sauvegarde ne sert à rien tant qu'on n'a pas vérifié qu'elle fonctionne vraiment. Planifie donc au moins un essai complet sur une base de test et chronomètre-le, car c'est la seule façon de connaître la durée réelle d'une remise en service.

## Contrôler qui accède aux données

Le contrôle des accès répond à une question simple : qui peut lire quoi, et qui peut modifier quoi ? La règle de base s'appelle le **principe du moindre privilège** : chaque personne et chaque programme ne reçoit que les droits strictement nécessaires à son rôle.

Pour une base sur un serveur, ce principe se traduit par des comptes séparés :

- **Le compte de l'application** lit et modifie les données, mais il ne peut ni supprimer de tables ni changer leur structure.
- **Le compte des migrations** modifie la structure des tables, mais il ne sert qu'au moment des déploiements.
- **Les comptes humains**, utilisés pour le support ou l'analyse, sont nominatifs et le plus souvent limités à la lecture seule.

Trois erreurs reviennent souvent dans les projets :

- **Exposer la base sur Internet.** Une base qui accepte les connexions de n'importe quelle adresse subit des tentatives d'intrusion en permanence. Seuls les serveurs de l'application doivent pouvoir s'y connecter.
- **Écrire le mot de passe de la base dans le code.** Il finit vite dans l'historique Git, parfois sur un dépôt public. Il faut donc placer les mots de passe dans des variables d'environnement ou dans un gestionnaire de secrets.
- **Construire des requêtes en collant du texte saisi par l'utilisateur.** Cela ouvre la porte aux injections SQL. Le cours SQL et ORM explique comment [séparer le SQL et les valeurs avec les paramètres](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres).

Certaines architectures, comme Supabase ou Firestore, laissent le navigateur interroger la base presque directement. Comme le serveur ne sert plus de filtre, les droits s'écrivent directement dans la base sous forme de règles par ligne, par exemple "un membre ne peut modifier que ses propres contributions". PostgreSQL appelle ce mécanisme la **sécurité au niveau des lignes** (*row-level security* en anglais). Il demande beaucoup de rigueur, car une seule règle oubliée peut rendre toute une table lisible par n'importe qui.

## Chiffrer les données

*Approfondissement*

Le chiffrement protège les données à deux moments. Le **chiffrement en transit** sécurise les échanges entre l'application et la base grâce au protocole TLS (le même que sur un site en HTTPS), afin d'empêcher qu'un observateur sur le réseau lise les requêtes ou les mots de passe. Le **chiffrement au repos** couvre quant à lui les fichiers de la base et les sauvegardes, pour qu'un disque ou une copie volés restent illisibles.

La plupart des services de bases gérées activent ces deux chiffrements par défaut, alors qu'il faut les configurer soi-même sur son propre serveur. Attention toutefois à leurs limites : le chiffrement au repos ne protège pas contre une personne qui récupère le compte de l'application, puisque la base lui renvoie les données en clair.

Les mots de passe des utilisateurs demandent un traitement à part. On ne les chiffre pas, car personne ne doit pouvoir retrouver le mot de passe d'origine : on stocke seulement leur empreinte, calculée avec un algorithme conçu pour cet usage comme Argon2id. Le cours d'architecture logicielle cite la [recommandation de l'OWASP](/architecture-logicielle/04-criteres/) à ce sujet.

## Effacer une donnée partout

Le RGPD impose de ne conserver les données personnelles que le temps nécessaire et de les effacer quand une personne le demande, sauf obligation légale contraire. En France, par exemple, les factures doivent être conservées dix ans comme pièces comptables. Le cours [RGPD](/rgpd/#quand-lutilisateur-clique-sur-supprimer-mon-compte) détaille ce qu'il faut faire de chaque donnée quand une personne supprime son compte.

La difficulté technique vient des copies. Effacer une ligne dans la base principale ne suffit pas, car la donnée peut aussi se trouver dans un cache, dans les répliques, dans l'index de recherche, dans les journaux de l'application, dans les copies locales des navigateurs et dans les sauvegardes. Pour chaque copie, il faut savoir comment l'effacement l'atteint.

| Copie | Comment l'effacement l'atteint |
| --- | --- |
| Répliques | automatiquement, par la réplication |
| Cache | par invalidation, ou à l'expiration de la réponse |
| Index de recherche | par une suppression envoyée à l'index |
| Journaux de l'application | par une purge automatique après une durée fixée |
| Copies locales des navigateurs | par la synchronisation, à la prochaine connexion de l'appareil |
| Sauvegardes | à leur expiration, et en effaçant de nouveau la personne si une sauvegarde est restaurée |

Les sauvegardes forment un cas particulier, car on ne modifie pas une archive déjà enregistrée. Il faut donc décider et documenter deux points : combien de temps on conserve chaque sauvegarde, et comment on efface à nouveau les comptes supprimés si l'on doit en restaurer une.

Une pratique répandue consiste à ajouter une colonne `deleted_at` pour masquer les lignes sans les retirer de la table. Cette **suppression logique** permet d'annuler facilement une erreur, mais la donnée reste bien présente dans la base. Pour des données personnelles, elle doit donc être suivie d'un effacement définitif après un délai fixé à l'avance.

## Estimer le coût

Le coût d'une base ne se limite pas à la facture de l'hébergeur. Il comprend quatre parts :

1. **L'hébergement** : la location de la machine ou du service, facturée chaque mois.
2. **Le stockage** : les données, leurs index, leurs répliques et leurs sauvegardes.
3. **Les transferts** : certains fournisseurs facturent les données qui sortent de leur centre de données.
4. **Le temps humain** : l'administration, les mises à jour et la gestion des incidents. C'est souvent la part la plus importante pour une petite équipe.

Le temps humain se chiffre comme le reste. Si la base demande deux heures de maintenance par mois, cela représente déjà 24 heures par an (2 × 12), sans même compter les incidents. Une base gérée plus chère chaque mois peut donc revenir moins cher au total si elle évite ce travail.

Les copies multiplient aussi le stockage. Prenons une base de 10 gigaoctets, avec 2 répliques et 30 sauvegardes complètes quotidiennes. La base et ses répliques occupent déjà 30 gigaoctets (3 × 10), auxquels s'ajoutent 300 gigaoctets de sauvegardes (30 × 10), soit un total de 330 gigaoctets, c'est-à-dire 33 fois le volume de départ. Des sauvegardes **incrémentales**, qui ne gardent que les changements depuis la sauvegarde précédente, réduisent fortement ce total.

Ce volume a aussi un coût matériel et environnemental. Chaque gigaoctet stocké mobilise des disques qu'il a fallu fabriquer, qui consomment de l'électricité et qu'il faudra remplacer. Ne garder que les données utiles, fixer des durées de conservation et ajuster le nombre de copies au besoin réel réduit à la fois la facture, l'empreinte matérielle et les risques sur les données personnelles.

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire.

1. Fixe sa perte maximale acceptable et sa durée d'interruption acceptable. Justifie chaque durée par une conséquence concrète pour les utilisateurs.
2. Décris sa politique de sauvegarde avec la règle 3-2-1.
3. Liste les comptes qui accèdent à la base et les droits de chacun.
4. Choisis une donnée personnelle et indique, pour chaque copie, comment son effacement l'atteint.

## À retenir

1. Une base demande une personne responsable pendant toute sa vie, y compris pour sa fermeture à la fin du projet.
2. Une politique de sauvegarde se définit à partir de la perte acceptable et de la durée d'interruption tolérée, mais elle ne vaut rien tant qu'on n'a pas testé la restauration.
3. Effacer une donnée personnelle implique de suivre toutes ses copies, des répliques jusqu'aux sauvegardes.
