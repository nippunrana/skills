# Publishing: paste, pictures, roles, repairs

Every step was tested in the WordPress 7.1 and 7.2 editors, unless it says otherwise. Give the user only the parts they need, in their language, with the English button names if their WordPress is in English.

## Paste

The file is pasted once, as a whole. WordPress splits it into its blocks by itself.

1. In WordPress: **Posts → Add Post** (or **Pages → Add Page**). If a window with patterns opens, close it. Type the title.
2. Open the **⋮ Options** menu at the top right and choose **Code editor**. Shortcut: ⇧⌥⌘M on a Mac, Ctrl+Shift+Alt+M on Windows.
3. Open `<slug>.txt`, copy everything, and paste it into the large text field below the title.
4. Click **Exit code editor**. The page now consists of normal blocks that can be clicked and edited.
5. Bring in the pictures (below), look at **Preview**, publish.

If you work on the user's own computer, offer to put the code on their clipboard, so that they only have to paste. Ask first, because it replaces what is on the clipboard:
- Mac: `LANG=en_US.UTF-8 pbcopy < <slug>.txt`
- Windows (PowerShell): `Get-Content -Raw -Encoding utf8 <slug>.txt | Set-Clipboard`
- Linux: `xclip -selection clipboard < <slug>.txt`

**If the user wants to paste into a block instead:** add a **Custom HTML** block → **Edit HTML** → paste → **Update**. Then open that block's own **⋮** menu and choose **Convert to Blocks**. Without this last step the page shows, but its parts cannot be moved, and wide and full-width sections stay narrow.

**These do not work; say so if the user plans one of them:**
- A **Code** block shows the code itself to the readers. Rescue: change the block to Custom HTML with the block's icon, then **Convert to Blocks**.
- Copying from a code editor such as VS Code straight onto the page turns every line of code into a paragraph.

To replace an existing post, open its Code editor, select everything, and paste over it.

## Pictures

Every picture ends up in the site's own media library. Only then does WordPress send phones a small version, reserve the space, and load it when it is needed. Measured on one test page with six pictures: 225 KB on first load from the library, 1,337 KB from another server.

**Before pasting, all at once** (the shortest way with several files):
1. In WordPress: **Media → Add Media File**. Drop all files there together: the user's own, or everything in the folder `<slug>-images`. The file names have to stay as they are.
2. The user sends you the address of the site, or the links of the pictures. Run the checker again with `--site https://their-site.com`. It writes link and ID into each block, and into an upload slot also the alt text.
3. The user pastes the file. For these pictures nothing is left to do.

- The checker reads the media list that WordPress shows to every visitor. Never ask for a password.
- If the checker cannot read the list, the user opens `https://their-site.com/?rest_route=/wp/v2/media&per_page=100&_fields=id,source_url` in their browser and sends you the text. It names the newest 100 files with their IDs. Write link and ID into each block (`"id":123`, in Media & Text `"mediaId":123`).
- If the browser shows an error too, a security plugin has closed the list. Then the user clicks a picture in **Media → Library**, and the address in the browser ends in its ID: `item=123`. With many pictures leave the upload slots instead; the user fills them with **Add image → Open Media Library**.
- A picture that was uploaded inside a draft is not in the list before that draft is published.

**Pictures that have a web address** (the checker lists them as "one click before publishing"):
1. Click **Publish** once. Before anything goes live, a panel opens. It shows **Suggestion: External media** with the pictures.
2. Click **Upload** there. All of them are copied into the library. Alt texts and captions stay.

Do not use the upload button in the toolbar of a single picture: it deletes the alt text (tested in 7.1).

**Upload slots** (the checker lists them with the name of the file). They are the grey boxes in the page:
1. Click a box. The line at the bottom of the window now ends with the name of its file, such as `Upload: team.jpg`.
2. In the toolbar above the box, click **Add image** → **Upload**, and choose the file with that name from the folder `<slug>-images`. That is all for files from this folder: WordPress takes the alt text from the file. Size and caption stay.
3. Only for a picture that did not come from this folder: paste the alt text from your table into **Alternative text** in the sidebar, after uploading. Uploading clears that field. It can also bring a caption along that a camera or photo agency has written into the file, even in place of yours; then correct the caption, too.

- Dragging the file onto the box works only if the box is at least 160px wide. Next to a smaller one, such as a logo, WordPress adds a second picture in full size. Undo that, and use the toolbar.
- A Cover shows its colour instead of a grey box, and its button is called **Add media**. Media & Text, video, audio and file have an **Upload** button in the box itself.
- An empty slot is invisible to readers, so a forgotten one does no harm.
- Remind the user about rights when the pictures come from a site that is not theirs.

**Featured image.** The large picture at the top of an article usually belongs in **Post → Set featured image**, not in the content. Most themes print it above the text, and it appears in post lists and when the link is shared. If it is in both places, readers see it twice.

## Hide the title above a hero

The theme prints the page title above the content, so a page with a hero shows two headlines.

1. **Block theme:** in the right sidebar on the **Page** tab, click the name next to **Template**, then **Change template** → **Page No Title**. In 7.2 a list opens instead; choose **Pages No Title**. The name can differ from theme to theme.
   **Classic theme:** the switch is behind a button at the top of the editor. Kadence: **Page Settings** → Page Title → **Disable**. Astra: **Astra Settings** → **Disable Elements** → **Disable Banner Area**.
2. Click the headline in the hero and choose **H1** in the sidebar, because the page has no h1 any more.

Without such a switch the user keeps both, and the headline stays H2.

## From edge to edge

How wide a page may get is decided by the template of the theme, not by the content. If the page stands in a narrow column:

1. Choose a template without sidebar and with full width, if the theme has one (Kadence: **Page Settings** → Page Layout → **Fullwidth**).
2. In the user's own theme: a page template that prints the content without a sidebar and without a maximum width.
3. Neither is possible, and the column stands in the middle of the page without a sidebar: this CSS, once, under **Appearance → Customize → Additional CSS**. With a sidebar or a column that is not centred it moves the page off the screen.
   ```css
   .alignfull:not(.alignfull *) { width: 100vw !important; max-width: none !important; margin-inline: calc(50% - 50vw) !important; }
   html { overflow-x: clip; }
   ```

## Roles

Administrators and editors can save everything. For authors and contributors, and for everybody except the network administrator on a multisite network, WordPress removes:
- additional CSS on a block. **This includes the CSS that keeps the theme out of a page with its own design,** so such a page has to be saved by an administrator or editor;
- `<style>`, `<script>`, `<svg>`, `<iframe>` and form tags in Custom HTML. The CSS inside then shows as text on the page;
- `rgb()`, `hsl()` and similar colours. The checker already turns those into hex.

## Later changes in the editor

- Texts, pictures, colours, sizes and distances of a single block are changed in the sidebar, as usual.
- In themes without block spacing, the sidebar has no field for block spacing, padding and content width. Change them in the file, and paste again.
- In a page with its own design, a new link or heading colour for a whole section does nothing. Set it on the single heading or paragraph, or change it in the file.
- Font sizes stand in the code as `+17px`. The plus sign keeps block themes from shrinking them on phones, and the sidebar shows 17 px.

## When something looks wrong

| What the user sees | Why, and what to do |
|---|---|
| "This block contains unexpected or invalid content" | The file was changed after the check. Run the checker again and paste again. |
| Code is visible on the page | It was pasted into the wrong place. Use the Code editor. |
| CSS text at the top of a section | Their role may not save `<style>`. Rebuild that part with block settings. |
| The colours are right, but headings, buttons or distances look like the theme | An author saved the page, and WordPress removed the CSS. An administrator or editor pastes it again. |
| One detail still looks like the theme, often a button under the mouse | The theme marks that rule with `!important`. Ask for a screenshot and the name of the theme, and set the value on the block as `"css"`, or change the rule in the user's own theme. |
| The title appears twice | The theme prints it. Delete the heading in the content, or hide the title (above). |
| The page is not as wide as the screen, or a sidebar stands beside it | See "From edge to edge". |
| A picture is missing | An upload slot is still empty. |
| WordPress offers to import a picture that is in the library already | The ID is missing in its block. Do not click **Upload**, which makes a second copy. Run the checker with `--site` and paste again. |
| A second, large picture stands beside a small slot | The file was dropped onto a box that is too small. Delete that picture, and fill the slot with **Add image** in the toolbar. |
| Other fonts than in the design | Fonts come from the theme. Add one under **Appearance → Fonts**. |
