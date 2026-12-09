# Carnet d'Asie — mode d'emploi (version GitHub Pages)

Site du tour en Asie d'Antoine et Emma, hébergé gratuitement sur GitHub Pages.
Pendant le voyage, **le seul fichier à modifier est `donnees.json`**, et on ajoute les photos et vidéos dans les dossiers `photos/` et `videos/`.

---

## 1. Mettre le site en ligne (une seule fois, sur ordinateur, 10 minutes)

1. Créez un compte gratuit sur **github.com** (un pseudo court, par exemple `antoine-emma` : il apparaîtra dans l'adresse du site).
2. En haut à droite, **+ → New repository**.
   - Nom : `carnet-asie`
   - Cochez **Public** (obligatoire pour GitHub Pages gratuit).
   - Cliquez **Create repository**.
3. Sur la page du dépôt, cliquez **uploading an existing file** (ou **Add file → Upload files**).
4. Décompressez l'archive `carnet-asie-github.zip` sur votre ordinateur, puis **glissez tout son contenu** (fichiers ET dossiers `img`, `photos`, `videos`) dans la fenêtre. Cliquez **Commit changes**.
5. Allez dans **Settings → Pages**. Sous « Build and deployment », choisissez **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
6. Attendez 1 à 2 minutes. L'adresse du site s'affiche en haut de cette page :
   `https://VOTRE-PSEUDO.github.io/carnet-asie/`
7. Envoyez cette adresse à Claude : il refera les cartes QR code à imprimer. (Le QR code en bas du site se met à jour tout seul.)

**Pour qu'Emma puisse aussi publier :** Settings → Collaborators → Add people → son pseudo GitHub. Elle crée son propre compte gratuit et accepte l'invitation.

---

## 2. Ajouter une étape pendant le voyage (depuis le téléphone)

Utilisez le **navigateur** du téléphone sur github.com, connecté à votre compte (l'application GitHub ne permet pas bien d'envoyer des fichiers).

### a) Envoyer les photos et la vidéo
1. Ouvrez le dossier `photos` du dépôt → **Add file → Upload files** → choisissez vos photos → **Commit changes**.
2. Même chose dans `videos` pour la courte vidéo de la ville.
3. Nommez les fichiers simplement, **en minuscules, sans espace ni accent** : `kohtao-1.jpg`, `kohtao-2.jpg`, `kohtao.mp4`.

### b) Écrire l'étape dans `donnees.json`
1. Ouvrez `donnees.json` → icône **crayon** (Edit).
2. Dans `"journal": [ … ]`, ajoutez un bloc, **séparé du précédent par une virgule** :

```json
    {
      "date": "2027-04-09",
      "etape": "kohtao",
      "titre": "Koh Tao : on apprend à plonger",
      "texte": "Premier jour du cours PADI. Des poissons partout.",
      "video": "videos/kohtao.mp4",
      "photos": ["photos/kohtao-1.jpg", "photos/kohtao-2.jpg"],
      "album": "https://photos.app.goo.gl/...",
      "youtube": [ { "titre": "Plongée à Shark Bay", "url": "https://youtu.be/..." } ]
    }
```

   - `video`, `photos`, `album`, `youtube` sont facultatifs : supprimez les lignes inutiles (attention à la virgule de la dernière ligne restante, qui doit disparaître).
   - Pour une légende de photo : `{ "src": "photos/kohtao-1.jpg", "legende": "Shark Bay au coucher du soleil" }` à la place de `"photos/kohtao-1.jpg"`.
3. Mettez à jour en haut du fichier :
   - `"ici": "kohtao"` (votre étape actuelle, entre guillemets)
   - `"compteur": { "km": 1250, "jours": null, "maj": "2027-04-09" }`
4. **Commit changes**. Le site se met à jour en 1 à 2 minutes.
5. Ouvrez le site, puis le bouton **Partager sur WhatsApp** pour prévenir le groupe.

**En cas d'erreur de frappe** (virgule ou guillemet oublié), un bandeau rouge en haut du site indique la ligne à corriger. Le site reste visible.

### Noms des étapes (champ `"etape"`)
bangkok, ayutthaya, kohtao, kohphangan, siemreap, battambang, phnompenh, kohrong, kampot, kep, cantho, hcmv, hoian, hue, lanha, hanoi, ninhbinh, babe, caobang, hagiang, sapa, shanghai, zhangjiajie, chongqing, chengdu, xian, pekin, seoul, gyeongju, busan, tokyo, nikko, hakone, hiroshima, kyoto, osaka, taipei, hualien, taitung, tainan, sunmoonlake, puertoprincesa, elnido, coron, yogyakarta, bromo, ubud, labuanbajo, bajawa, ende.

Pour une étape qui n'est pas dans la liste (escale, imprévu), ajoutez-la dans `"lieuxHorsItineraire"` comme l'exemple de Tours : elle apparaîtra dans le journal et sur la page du pays, mais pas sur la carte.

### Lien Polarsteps (facultatif)
Si vous utilisez aussi Polarsteps, mettez son lien dans `"lienDirect": "https://..."` : un bouton **Suivre en direct** apparaît dans « Quoi de neuf ? ».

---

## 3. Bonnes pratiques

- **Avant le départ :** désactivez la localisation dans l'appareil photo du téléphone, pour que les photos publiées ne révèlent pas où vous dormez. Publiez avec un léger décalage, jamais le nom de l'hôtel.
- **Photos :** visez moins de 1 Mo par photo (une app de redimensionnement gratuite suffit, ou l'option « taille moyenne » au partage). Le site entier doit rester sous **1 Go**.
- **Vidéos :** gardez sur le site des clips courts (30-60 s, 720p, moins de 20 Mo ; l'envoi par le navigateur est limité à 25 Mo par fichier). Les vidéos longues et la 4K vont sur **YouTube** (non répertoriées) et se mettent dans `"youtube"`.
- **Supprimer le test de Tours** avant d'envoyer le lien : retirez son bloc dans `"journal"`, et les fichiers `photos/tours-test-*.jpg` et `videos/tours-test.mp4`.
- **Aperçu avec exemples :** ajoutez `#apercu` à la fin de l'adresse.

## Questions-réponses (onglet « Questions »)

Les visiteurs écrivent leur question dans le formulaire de l'onglet **Questions** : elle part sur WhatsApp, déjà rédigée, et c'est eux qui choisissent à qui l'envoyer (Antoine, Emma ou le groupe). Le site n'a pas de serveur, donc rien ne s'affiche tout seul : c'est vous qui publiez les réponses.

Pour publier une réponse, ajoutez un bloc dans la liste `questions` de **donnees.json** :

```json
{ "question": "Qu'avez-vous préféré manger au Vietnam ?", "reponse": "Le bún chả à Hanoï !", "de": "Mamie", "date": "2027-07-12" }
```

`de` (prénom de la personne) et `date` sont facultatifs. Les questions s'affichent dans l'ordre de la liste.

Pour que les questions arrivent directement chez vous, remplissez `contact` dans donnees.json :
- `"whatsapp": "33612345678"` : numéro au format international, sans le + ni le 0 du début ;
- `"email": "vous@exemple.fr"` : ajoute un lien « Ou par e-mail ».

Laissez `null` pour ne rien afficher. Attention : ce qui est écrit dans donnees.json est public.
