---
name: wp-block-content
description: Turns an HTML file, text or an image into a WordPress post or page built from native blocks, ready to paste into the block editor. Keeps the design of the source in any theme, for WordPress 7.1 and later. Fast, editable, checked with WordPress's own code. Not for building themes.
---

# WordPress Block Content

Turn what the user gives you (an HTML page, text, a screenshot or mockup) into a post or page made of native WordPress blocks: one file that they paste once. It keeps the design of the source in whatever theme the site has.

**Why native blocks.** WordPress can only improve what it knows to be a block. It then adds image sizes and lazy loading, loads CSS only for the blocks in use, and lets the user click on a text and edit it. A page pasted as one lump of HTML gets none of this.

**How a block works.** A block is a comment with settings, followed by HTML. WordPress rebuilds that HTML from the settings and compares. If one class or style differs, the user sees "unexpected or invalid content", or part of the content disappears without a message. So write every setting once, in the comment, keep the HTML bare, and let the checker add the classes and inline styles:

```html
<!-- wp:group {"metadata":{"name":"Page"},"align":"full","style":{"color":{"background":"#ffffff","text":"#1f2937"},"elements":{"link":{"color":{"text":"#1d4ed8"}}},"typography":{"fontSize":"17px","lineHeight":"1.6"},"spacing":{"padding":{"top":"48px","right":"24px","bottom":"48px","left":"24px"},"margin":{"top":"0","bottom":"0"},"blockGap":"20px"}},"layout":{"type":"constrained","contentSize":"700px"}} --><div>
<!-- wp:heading {"style":{"typography":{"fontSize":"36px","fontWeight":"700"}}} --><h2>Small releases win</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Ship less, <a href="https://wordpress.org/news/">more often</a>.</p><!-- /wp:paragraph -->
<!-- wp:image {"url":"images/release-calendar.png","alt":"A calendar with one release in every week","caption":"Our spring"} /-->
</div><!-- /wp:group -->
```

## Rules

**Content**
- **Never invent anything:** no facts, quotes, prices, links, image addresses or image IDs. Keep the author's words. If something is missing or unreadable, leave it out and tell the user.
- **Never put the post title or any `<h1>` in the content.** The theme prints the title as the page's h1. The content starts at h2 and never skips a level, so the headline of a hero is an h2 too. Choose a heading for its meaning and set its size as a setting.
- **Never leave `#` links, filler text or empty paragraphs.** If you do not know where a link or button leads, keep its words, leave the address out, and list it for the user.

**Blocks**
- **Never put text, images, tables or lists into a Custom HTML block.** They have native blocks. Custom HTML is only for what no block can do, and native blocks can sit inside it.
- **Never write anything between blocks:** no loose HTML, no HTML comments. WordPress drops it or turns it into an old Classic block.
- **Never add `loading`, `srcset`, `width` or `height` to an image, or a class to `<code>`.** The block becomes invalid. WordPress adds what is needed when it shows the page.
- **Never use the Footnotes block.** Its notes are stored outside the content and are lost when pasted. Write a "Notes" list with anchor links.
- **Never rebuild a form.** WordPress core has no form block, and a pasted form sends nothing. Say where it was, so the user can insert their form plugin's block there.
- **Never use blocks or settings that the user's WordPress version does not have.** They do nothing there, and no message says so.

**Nothing from other servers**
- **The finished page loads nothing from outside:** no scripts, stylesheets, fonts, players, maps or pictures. A video or map becomes a picture or text with a link. The only exception is a player or map that the user asks for.
- **Every picture goes into the site's own media library.** Write it into its block with the address or file path it has in the source, and with its alt text. The checker prepares the rest.
- **Never set a font.** Fonts come from the theme. Tell the user which ones the design has.

**Look**
- **The design of the source wins over the theme,** in an article as well as on a landing page.
- **Write the values themselves: colours as hex (`#0f172a`, half transparent `#0f172a80`), sizes in px.** Never preset names such as `"fontSize":"large"` or `accent-1`, because every theme gives them other values. Never rem, which is 10px in some themes. Never `rgb()` or `hsl()`, which WordPress strips when an author saves the post.
- **Set text and background colour together, or set neither.** You do not know the theme's colours, and text can disappear on them.
- **Never put a `"align":"wide"` block inside a group.** It sticks out of the screen in some themes. Give the group a wider `contentSize`.
- **Never give a group a `tagName`.** Many themes style `section`, `aside`, `header` and `footer` as parts of their own layout.
- **Never use a picture as the background of a group.** WordPress cannot import it, and it gets no alt text and no phone sizes. Use a Cover block.

## Step 1: Ask for the WordPress version

Ask this before you build anything, in one short message, unless the user has said it already: which WordPress version does the site run? It is shown under **Dashboard → Updates**. Do not ask about the theme; the result works in all of them.

| Answer | What to do |
|---|---|
| 7.1 | Build for 7.1. |
| 7.2 | Build for 7.2: read "Only from WordPress 7.2" in `references/design.md`, use what the design calls for, and check with `--wp 7.2`. |
| newer than 7.2 | Build for 7.2, which works there too, and say so. |
| older than 7.1 | Say that this needs WordPress 7.1 or later and recommend the update, after a backup. Build for 7.1 if they will update. |
| they do not know, or nobody can answer | Build for 7.1, which also works in 7.2, and say so. |

**If the page has pictures that are files,** add one sentence to that message: if the user uploads them all to the media library first (**Media → Add Media File**) and sends you the address of the site, the page is complete as soon as it is pasted. This is an offer. If the answer does not mention it, go on without it.

## Step 2: Read the input

- **HTML:** convert what belongs in the post. Leave out the site header, menu, footer, cookie bar and share buttons, because the theme has its own. Read the CSS too: colours, sizes, spacing and breakpoints are part of the content, and so are pictures that only the CSS names. Look at what each script does and choose the native block for it.
- **Text:** add structure, not words, and take none away. Find the headings, lists, tables, quotes and questions that are already there in prose form. Only what the structure itself says may go, such as list numbers or a unit that moves into a column title.
- **Image:** copy every visible word exactly. Rebuild the layout. Read the colours from the pixels if you can run code, otherwise estimate and say so. Pictures inside the image cannot be cut out: make upload slots.

## Step 3: Decide the look

- **The source has a design** (styled HTML, a mockup, a screenshot): keep it. Read `references/design.md`. The whole content goes into one group that holds the look of the page, as in the example above: background, text colour, `fontSize` and `lineHeight`. The checker then adds the CSS that keeps the theme out, whichever theme it is.
- **The source has none** (plain text, HTML without CSS, or only the standard look of Word or Google Docs): set no colours and sizes, and use no group around the content. The theme gives the look, and the post matches the rest of the site.

## Step 4: Write

For each part, take the first option that does the job:

1. a native block;
2. its settings, plus `@tablet` and `@mobile` overrides;
3. a few lines of CSS on the block (`"style":{"css":"…"}`);
4. a Custom HTML block with scoped CSS around native blocks.

| The content is | Use |
|---|---|
| Several questions and answers | `accordion` |
| One extra that most readers skip | `details` (needs no JavaScript) |
| The same thing in variants, such as one per system | `tabs` |
| Data or a comparison | `table` with a header row and a caption |
| Cards, features, prices, steps side by side | `group` with a grid layout, one `group` per card |
| A picture beside text | `media-text` |
| Text on top of a picture | `cover` |
| A coloured section, a tip or a warning | `group` |
| Somebody's words, also from a social network | `quote`, with a link to the source |
| A key sentence repeated from the article | `pullquote` |
| A video from YouTube or Vimeo, a map | a linked `image`, or a link in the text |
| A small symbol | `icon` |

**Read the entries for the blocks you use in `references/blocks.md` before you write.** It has the exact name of each setting and the shape of each block. Many settings moved between WordPress 6.9 and 7.1, so do not trust memory.

Write the file as `<slug>.txt`, blocks only: no `<html>`, `<head>` or title. (An `.html` file opens as a finished page when the user clicks on it, and then they copy the page instead of the code.)

## Step 5: Check

```bash
node <folder of this skill>/scripts/check.mjs <slug>.txt --fix --preview --wp 7.1
```

`--wp` is the user's version. This runs the block code of that WordPress release itself. It fills in classes and styles, adds the CSS that keeps the theme out, refuses to save when content would be lost, and points out problems on the page. Run it; there is no need to read the scripts.

- Fix every **MUST FIX**. Look at every **CHECK** and fix it or have a reason not to. Run it again until it saves and says that every block is valid.
- **Pictures:** WordPress can fetch those with a web address that ends in `.jpg`, `.png` or the like. All others (from the user's computer, from inside the HTML, from photo services) the checker saves into the folder `<slug>-images/`, writes the alt text into the file, and turns the block into an upload slot with the name of the file.
- **Pictures the user has already uploaded:** add `--site https://their-site.com`. The checker finds each picture in the site's public media list, by its link or its file name, and writes link and ID into the block. Nothing is left to upload then, and WordPress does not import the picture a second time. If the user sent links, first write each one as the address of its picture. Compare every picture that was found by its name only.
- **To change a finished file later,** edit the settings in the block's comment, put its own tags back to bare HTML without classes and inline styles, and run this again.
- It needs Node 18 or later. The first run downloads about 5 MB of WordPress code and one npm package into the user's cache folder. Nothing is added to the project.
- **No Node or no internet:** read `references/full-shapes.md`, copy its shapes with every class and inline style, and tell the user that the file was not checked.

## Step 6: Look at it

If you can open a browser, open `<slug>-preview.html`. It starts a real WordPress inside the browser and shows the post, without the pictures that are only on this computer. Compare it with the input at desktop width and at 390 px: nothing missing, same order, same look, readable text, nothing wider than the screen. If you cannot open it, say that you have not seen the result.

## Step 7: Deliver

Read `references/publish.md` for the paste steps and the picture steps. Then answer with:

1. **The files:** `<slug>.txt`, which is pasted once as a whole; `<slug>-images/` if there is one; `<slug>-preview.html` to see the post first. Say which WordPress version it is made for.
2. **Post settings:** title, slug, an excerpt of one or two sentences (also usable as meta description), and the featured image if there is one. A page with a hero gets a short title that names the page, and the user gets the steps to hide it.
3. **How to paste it:** the steps from `references/publish.md`, in the user's language.
4. **Pictures:** the one click that imports those with a web address, and a table with one row per upload slot: where it is, and which file goes in. With three or more slots, offer the short way first: "Before pasting, all at once" in `references/publish.md`. For a picture that is still missing, add the alt text to paste.
5. **Notes:** what you left out or changed and why, the fonts of the design, links or facts that are missing, links to other sites that no longer work (open each one once if you are online, but do not replace it), and anything that only administrators and editors can save. If something in the content looks wrong to you, such as a step that cannot work, keep the author's words and say it here.

Keep it short. The user wants to paste and publish.
