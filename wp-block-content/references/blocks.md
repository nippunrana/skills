# Blocks: settings and shapes

Setting names and shapes for WordPress 7.1, read from its source. The examples are in **short form**: settings in the comment, bare HTML. `scripts/check.mjs --fix` completes them. If the checker cannot run, use the same examples in full form from `full-shapes.md`.

Text, addresses and alt texts may also be written as settings, which is the shortest way to write small blocks: `<!-- wp:button {"url":"…","text":"…"} /-->`. Inside a setting, write `"` as `\"`.

**Contents**
- [Settings most blocks share](#settings-most-blocks-share)
- Text: [paragraph](#paragraph) · [heading](#heading) · [list](#list) · [quote and pullquote](#quote-and-pullquote) · [code, preformatted, verse](#code-preformatted-verse) · [table](#table) · [math](#math)
- Media: [image](#image) · [gallery](#gallery) · [media-text](#media-text) · [cover](#cover) · [embed](#embed) · [video, audio, file](#video-audio-file) · [icon](#icon)
- Layout: [group](#group) · [columns](#columns) · [separator and spacer](#separator-and-spacer)
- Interaction: [buttons](#buttons) · [accordion](#accordion) · [details](#details) · [tabs](#tabs)
- Other: [social-links](#social-links) · [latest-posts](#latest-posts) · [more, nextpage, shortcode](#more-nextpage-shortcode) · [html](#html)

## Settings most blocks share

| Setting | Meaning |
|---|---|
| `"align":"wide"` or `"full"` | Wider than the text. `full` is for the group around a page with its own design. `wide` is for a large picture or table in a post that follows the theme, never inside a group. Many themes ignore both, so the content must also look right in a narrow column. |
| `"anchor":"pricing"` | The id for `#pricing` links |
| `"className":"is-style-…"` | A block style (listed per block) or your own class |
| `"metadata":{"name":"Pricing"}` | The name shown in the editor's List View. Name every section. |
| `"style":{…}` | Colours, sizes, distances and everything else: see `design.md` |

The examples show the shape of each block. In a page with its own design, headings, buttons and rows also need the values listed in `design.md`; in a post that follows the theme they need none.

Text alignment is `"style":{"typography":{"textAlign":"center"}}`. Only `quote` still takes the old form, `"textAlign":"center"` without `style`. The old `"align":"center"` on text no longer works.

## Text

### paragraph

```html
<!-- wp:paragraph --><p>Plain text with <strong>bold</strong>, <em>italic</em>, <code>code</code>, <a href="https://example.com/guide">a link</a> and a<br>line break.</p><!-- /wp:paragraph -->
```

One `<p>` per block. Inline tags that survive: `a strong em code kbd mark s sub sup u abbr small span br wbr img`. A long address or path can stick out on a narrow phone: put `<wbr>` where it may break, or give it a `code` block of its own.

Coloured words, also in headings: `<mark style="background-color:#00000000;color:#c2410c" class="has-inline-color">two words</mark>`. This is the editor's own format, so the user can change the colour in the toolbar. For a highlight set both colours.

Settings: `"dropCap":true`; two text columns: `"style":{"typography":{"textColumns":"2"}}`; first line indented: `"textIndent":"1.5em"` in the same place.

### heading

```html
<!-- wp:heading {"level":3,"anchor":"setup"} --><h3>Set it up</h3><!-- /wp:heading -->
```

Default level is 2. A bold paragraph is not a heading: readers with a screen reader and search engines cannot find it.

### list

```html
<!-- wp:list --><ul><li>First point</li><li>Second point<ul><li>A detail</li></ul></li></ul><!-- /wp:list -->
```

A plain nested list is enough, also with settings; the checker creates the list-item blocks. Numbered: `{"ordered":true}` with `<ol>`. Also `"start":4`, `"reversed":true`.

Notes at the end of an article: link to them with `<a href="#note-1">[1]</a>` and give each item an anchor, for which it has to be written as a block:

```html
<!-- wp:list {"ordered":true} --><ol><!-- wp:list-item {"anchor":"note-1"} --><li>Survey among 80 readers, May 2026.</li><!-- /wp:list-item --></ol><!-- /wp:list -->
```

### quote and pullquote

```html
<!-- wp:quote --><blockquote><!-- wp:paragraph --><p>We cut the queue in half.</p><!-- /wp:paragraph --><cite>Ada Berg, clinic manager</cite></blockquote><!-- /wp:quote -->

<!-- wp:pullquote --><figure><blockquote><p>We cut the queue in half.</p></blockquote></figure><!-- /wp:pullquote -->
```

Quote is somebody's words and holds paragraph blocks. If the text already says who speaks (“…,” says Ada), keep that sentence and leave out `<cite>`. Pullquote repeats a sentence of the article as decoration and holds plain `<p>`. Quote style: `is-style-plain`.

### code, preformatted, verse

```html
<!-- wp:code --><pre><code>if ( count &lt; 3 ) {
	retry();
}</code></pre><!-- /wp:code -->
```

Escape `<` as `&lt;` and `&` as `&amp;`. Core has no colour highlighting and no language setting; say the language in the text before it if it matters. `preformatted` is `<pre>` without `<code>`, for terminal output. `verse` is for poems.

### table

```html
<!-- wp:table {"className":"is-style-stripes"} --><figure><table><thead><tr><th data-align="left">Plan</th><th data-align="right">Price</th></tr></thead><tbody><tr><td>Basic</td><td data-align="right">€5</td></tr><tr><td>Team</td><td data-align="right">€12</td></tr></tbody></table><figcaption>Price per person and month</figcaption></figure><!-- /wp:table -->
```

Always a header row, and a caption that says what the table shows. Give every `th` a `data-align`, `left` included: most themes centre the titles above left-aligned cells. `td` takes it too, for `"center"` or `"right"`. Cells may have `colspan` and `rowspan`; a row title is `<th scope="row">`. Columns are equally wide by default; `"hasFixedLayout":false` fits them to their content. Widths set with CSS break on phones: the text of a narrow column runs into the next one. Lines between the rows only: `"style":{"border":{"width":"0 0 1px 0","style":"solid","color":"#d6dbea"}}`. Wide tables scroll sideways on phones by themselves. Tables are for data; for a layout use `group` or `columns`.

### math

```html
<!-- wp:math {"latex":"a^2+b^2=c^2"} --><div><math display="block"><semantics><mrow><msup><mi>a</mi><mn>2</mn></msup><mo>+</mo><msup><mi>b</mi><mn>2</mn></msup><mo>=</mo><msup><mi>c</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">a^2+b^2=c^2</annotation></semantics></math></div><!-- /wp:math -->
```

Needs both: `latex` for the editor, MathML for the page. No JavaScript is loaded.

## Media

### image

```html
<!-- wp:image {"url":"https://example.com/harbour.jpg","alt":"Fishing boats in the harbour at dawn","caption":"The harbour, 5 a.m."} /-->

<!-- wp:image {"metadata":{"name":"Upload: team.jpg"},"aspectRatio":"3/2","scale":"cover"} /-->
```

- The first is a picture you have. Write its address as it stands in the source, which can be a web address, a file path (seen from the folder of the `.txt` file) or a `data:` address, and always the alt text. The checker decides: WordPress imports it with one click, or the checker saves it for uploading and makes a slot of the block.
- The second is an **upload slot** for a picture you do not have. Visitors see nothing until it is filled. Do not write the alt text into the slot, since uploading clears it. Give it to the user in the table of pictures.
- Picture that is in the media library already: the checker finds its link and ID (`--site`). If the user gave you the ID, write it yourself: `"id":123`, in `media-text` `"mediaId":123`. Without the ID phones load the full size, and WordPress offers to import the picture a second time.
- `"aspectRatio":"16/9","scale":"cover"` crops to a shape and reserves the space, so the page does not jump. `"width":"480px"` is text with a unit.
- `"isDecorative":true` for pure decoration, with an empty alt.
- `"lightbox":{"enabled":true}` opens the image large on click (loads a little JavaScript).
- With a link: `"href":"https://…","linkDestination":"custom"`.
- Rounded corners: `"style":{"border":{"radius":"12px","width":"0px"}}`. Without the zero width some themes draw a dark border (Kadence). Fully round: `is-style-rounded`. Shadow and `"align"` (`left center right wide full`) work too.
- Alt text says what the picture tells the reader here, without "image of".

### gallery

```html
<!-- wp:gallery {"columns":3,"linkTo":"none","style":{"spacing":{"blockGap":"16px"}}} --><figure>
<!-- wp:image {"url":"https://example.com/oven.jpg","alt":"Bread in a stone oven"} /-->
<!-- wp:image {"url":"https://example.com/shelf.jpg","alt":"Loaves on a shelf"} /-->
<!-- wp:image {"url":"https://example.com/shop.jpg","alt":"The shop front"} /-->
</figure><!-- /wp:gallery -->
```

For three or more pictures of equal weight. It is also the replacement for sliders. `"imageCrop":false` keeps each picture's own shape.

### media-text

```html
<!-- wp:media-text {"mediaUrl":"https://example.com/workshop.jpg","mediaAlt":"Two people at a workbench","mediaType":"image","mediaPosition":"right","mediaWidth":45,"verticalAlignment":"center"} --><div><div>
<!-- wp:heading --><h2>Made by hand</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Every frame is cut and joined in our own workshop.</p><!-- /wp:paragraph -->
</div></div><!-- /wp:media-text -->
```

One picture beside text, stacked on phones. `mediaType` is required. If you do not have the picture, use `columns` with an image slot instead: an empty media-text shows an empty half.

### cover

```html
<!-- wp:cover {"url":"https://example.com/coast.jpg","alt":"Cliffs above a grey sea","dimRatio":60,"customOverlayColor":"#0f172a","isUserOverlayColor":true,"minHeight":60,"minHeightUnit":"vh","style":{"color":{"text":"#ffffff"},"spacing":{"padding":{"top":"64px","right":"24px","bottom":"64px","left":"24px"},"blockGap":"16px"}},"layout":{"type":"constrained","contentSize":"700px"}} --><div><div>
<!-- wp:heading {"style":{"typography":{"fontSize":"44px","fontWeight":"700","lineHeight":"1.15"}}} --><h2>Walk the coast path</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Nine stages, four days.</p><!-- /wp:paragraph -->
</div></div><!-- /wp:cover -->
```

Text on a picture. `dimRatio` is how strongly the overlay colour covers it, in steps of 10; 50 or more keeps text readable, and without it the picture is hidden. For exactly 55%, or a gradient that lets the picture through, write 100 and put the transparency into the colours: `#0f172a8c`. Without `url` the cover is a plain colour or `"customGradient":"linear-gradient(…)"`, so it still looks right while the picture is missing: name it `"metadata":{"name":"Upload: coast.jpg"}`. `"contentPosition":"bottom left"` moves the text, `"focalPoint":{"x":0.5,"y":0.3}` the picture.

### embed

A player, a map or a post from a social network loads scripts and pictures from other servers on every visit. So link to it instead:

```html
<!-- wp:image {"url":"https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg","alt":"Video: how the oven is built","caption":"Watch on YouTube (3 minutes)","href":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","linkDestination":"custom","aspectRatio":"16/9","scale":"cover"} /-->
```

- **YouTube:** the preview picture has the address above, with the ID of the video, and is imported with one click. The caption says that it is a video and where it opens.
- **Vimeo and others:** a slot for the preview picture, or a link in the text.
- **Map:** the address as text, with a link to the map.
- **Post from a social network:** a `quote` with its words, and a link in `<cite>`.

Only when the user asks for the player itself, use the block with the normal page address, never the `<iframe>` code:

```html
<!-- wp:embed {"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","type":"video","providerNameSlug":"youtube","responsive":true,"className":"wp-embed-aspect-16-9 wp-has-aspect-ratio"} /-->
```

Video sites (`youtube`, `vimeo`, `dailymotion`, `ted`) need `type`, `responsive` and the two classes; without them the player keeps a fixed size. X posts: `"type":"rich","providerNameSlug":"twitter"`. Spotify, SoundCloud: `"type":"rich"` with their name. A map is the `html` block with its `<iframe>`.

### video, audio, file

```html
<!-- wp:video {"metadata":{"name":"Upload: tour.mp4"},"caption":"A two-minute tour"} /-->

<!-- wp:audio {"metadata":{"name":"Upload: episode-4.mp3"}} /-->

<!-- wp:file {"metadata":{"name":"Upload: price-list.pdf"}} /-->
```

Upload slots: leave the address out, because WordPress does not import these files. Tell the user where the file is, in the table of pictures. Visitors see nothing until a slot is filled, except for the caption of a video.

A file that is already in the media library: `"src":"/wp-content/uploads/…"`, for `file` as `"href"` and `"textLinkHref"`, with `"fileName":"Price list (PDF)"`. Silent background loop instead of an animated GIF: `"autoplay":true,"loop":true,"muted":true,"playsInline":true,"controls":false`. A series of audio files: `playlist` with `playlist-track` blocks.

### icon

```html
<!-- wp:icon {"icon":"core/check","ariaLabel":"Included","style":{"dimensions":{"width":"24px"},"color":{"text":"#15803d"}}} /-->
```

Drawn as SVG by the server, without a font or script. Leave out `ariaLabel` when the text beside it says the same. An unknown name shows nothing. Names in 7.1, each written as `core/<name>`:

arrow-down-left arrow-down-right arrow-down arrow-left arrow-right arrow-up-left arrow-up-right arrow-up at-symbol audio bell block-default block-meta block-table calendar capture-photo capture-video cart category caution chart-bar check chevron-down chevron-down-small chevron-left chevron-left-small chevron-right chevron-right-small chevron-up chevron-up-down chevron-up-small comment cover create desktop download drawer-left drawer-right envelope error external file gallery group heading help home image info key language map-marker menu mobile more-horizontal more-vertical next paragraph payment pencil people plus plus-circle previous published quote receipt rss scheduled search settings shadow share shield shuffle star-empty star-filled star-half store styles symbol symbol-filled table tablet tag tip upload verse

Only from 7.2 on: asterisk backup brush button close cloud cloud-upload code cog columns crop currency-dollar dashboard database flip-horizontal flip-vertical folder funnel globe grid institution layout link lock media megaphone page pause pin play plugins post-comments reaction repeat rotate-left rotate-right sites skip-back skip-forward thumbs-down thumbs-up tool trash trending-up unlock update wordpress

## Layout

### group

The only container you need. `layout` decides how its children are placed:

| `"layout":` | Result |
|---|---|
| `{"type":"constrained","contentSize":"700px"}` | Children centred at that width. Use it for sections. `"justifyContent":"left"` keeps them at the left edge. |
| `{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}` | At most 3 equal columns, fewer when a column would get narrower than 260px. **`columnCount` alone never wraps on phones.** |
| `{"type":"flex","flexWrap":"wrap"}` | A row. `justifyContent`: `left center right space-between`; `verticalAlignment`: `top center bottom stretch`. |
| `{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}` | A stack. **Use it for every box with padding: cards, tips, notes.** Some themes add 40px of their own padding to other groups. `justifyContent` places the children: `left center right stretch`. |
| `{"type":"default"}` | Children fill the group. |

```html
<!-- wp:group {"style":{"spacing":{"blockGap":"24px"}},"layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}} --><div>
<!-- wp:group {"style":{"border":{"width":"1px","style":"solid","color":"#e5e7eb","radius":"12px"},"spacing":{"padding":{"top":"24px","right":"24px","bottom":"24px","left":"24px"},"margin":{"top":"0","right":"0","bottom":"0","left":"0"},"blockGap":"12px"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}} --><div>
<!-- wp:heading {"level":3,"style":{"typography":{"fontSize":"20px","fontWeight":"600"}}} --><h3>Open source</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Read the code, change it, share it.</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
</div><!-- /wp:group -->
```

Leave `tagName` out, so that every group is a `<div>`: many themes style `section`, `aside`, `header` and `footer` as parts of their own layout. Do not nest groups that change nothing.

### columns

```html
<!-- wp:columns {"verticalAlignment":"center","style":{"spacing":{"blockGap":"32px"}}} --><div>
<!-- wp:column {"verticalAlignment":"center","width":"60%","style":{"spacing":{"blockGap":"16px"}}} --><div>
<!-- wp:paragraph --><p>The wide side.</p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>It holds two texts, 16px apart.</p><!-- /wp:paragraph -->
</div><!-- /wp:column -->
<!-- wp:column {"verticalAlignment":"center","width":"40%"} --><div><!-- wp:paragraph --><p>The narrow side.</p><!-- /wp:paragraph --></div><!-- /wp:column -->
</div><!-- /wp:columns -->
```

For columns of different width. Stacks at 781px and below. For equal cards use a grid group.

### separator and spacer

```html
<!-- wp:separator {"className":"is-style-wide"} /-->
```

Colour: `"style":{"color":{"background":"#e5e7eb"}}`. Without a style the line is short. Styles: `is-style-wide`, `is-style-dots`. Avoid `spacer`: set `blockGap` or `margin` on the blocks instead, which can shrink on phones.

## Interaction

### buttons

```html
<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} --><div>
<!-- wp:button {"url":"https://example.com/book","text":"Book a table"} /-->
<!-- wp:button {"url":"https://example.com/menu","text":"See the menu","className":"is-style-outline"} /-->
</div><!-- /wp:buttons -->
```

Always inside `buttons`. If the address is unknown, leave `url` out: the button still looks right, and the user adds the link in the editor. In a post that follows the theme, a button without colours takes the theme's brand colour. In a page with its own design set all of these:

```html
<!-- wp:buttons --><div>
<!-- wp:button {"url":"https://example.com/book","text":"Book a table","style":{"color":{"background":"#1d4ed8","text":"#ffffff"},"typography":{"fontSize":"16px","fontWeight":"600"},"spacing":{"padding":{"top":"12px","right":"24px","bottom":"12px","left":"24px"}},"border":{"radius":"8px"},":hover":{"color":{"background":"#1e3a8a","text":"#ffffff"}},":focus-visible":{"color":{"background":"#1e3a8a","text":"#ffffff"}}}} /-->
</div><!-- /wp:buttons -->
```

Outlined: `"className":"is-style-outline"` with `"border":{"width":"2px","style":"solid","color":"#1d4ed8","radius":"8px"}` and no background. Full width on phones: `"style":{"@mobile":{"dimensions":{"width":"100%"}}}`. New tab: `"linkTarget":"_blank","rel":"noreferrer noopener"`.

### accordion

```html
<!-- wp:accordion --><div>
<!-- wp:accordion-item --><div>
<!-- wp:accordion-heading {"title":"Do you ship abroad?"} /-->
<!-- wp:accordion-panel --><div><!-- wp:paragraph --><p>Yes, to all of Europe.</p><!-- /wp:paragraph --></div><!-- /wp:accordion-panel -->
</div><!-- /wp:accordion-item -->
<!-- wp:accordion-item --><div>
<!-- wp:accordion-heading {"title":"Can I return an order?"} /-->
<!-- wp:accordion-panel --><div><!-- wp:paragraph --><p>Within 30 days.</p><!-- /wp:paragraph --></div><!-- /wp:accordion-panel -->
</div><!-- /wp:accordion-item -->
</div><!-- /wp:accordion -->
```

The questions are h3 headings. For h2, set `"headingLevel":2` on the accordion **and** `"level":2` on every accordion-heading. `"autoclose":true` keeps one item open at a time. `"openByDefault":true` on an item opens it. Closed answers are found by the browser's page search.

### details

```html
<!-- wp:details {"summary":"How we measured this"} --><details><!-- wp:paragraph --><p>Ten runs on the same phone, median reported.</p><!-- /wp:paragraph --></details><!-- /wp:details -->
```

Plain HTML, no JavaScript. `"showContent":true` starts open.

### tabs

```html
<!-- wp:tabs --><div>
<!-- wp:tab-list --><div><button>macOS</button><button>Windows</button></div><!-- /wp:tab-list -->
<!-- wp:tab-panels --><div>
<!-- wp:tab-panel {"label":"macOS"} --><section><!-- wp:paragraph --><p>Drag the app to Applications.</p><!-- /wp:paragraph --></section><!-- /wp:tab-panel -->
<!-- wp:tab-panel {"label":"Windows"} --><section><!-- wp:paragraph --><p>Run the installer.</p><!-- /wp:paragraph --></section><!-- /wp:tab-panel -->
</div><!-- /wp:tab-panels -->
</div><!-- /wp:tabs -->
```

One `<button>` per panel, with the same text as the panel's `label`. **If a button is missing, WordPress reports no error but visitors cannot open that panel.** Keep the labels to one or two words, or they wrap on phones. Only for content of which a reader needs one variant. What everybody should read belongs in headings.

## Other

### social-links

```html
<!-- wp:social-links {"className":"is-style-logos-only"} --><ul>
<!-- wp:social-link {"service":"github","url":"https://github.com/WordPress"} /-->
<!-- wp:social-link {"service":"mastodon","url":"https://mastodon.social/@WordPress"} /-->
</ul><!-- /wp:social-links -->
```

Services: amazon bandcamp behance bluesky chain codepen deviantart discord dribbble dropbox etsy facebook feed fivehundredpx flickr foursquare github goodreads google gravatar instagram lastfm linkedin mail mastodon medium meetup patreon pinterest pocket reddit share skype snapchat soundcloud spotify telegram threads tiktok tumblr twitch twitter vimeo vk whatsapp wordpress x yelp youtube. Styles: `is-style-logos-only`, `is-style-pill-shape`. Without colours each logo has the colour of its service, in some themes that of their lists. So on a page with a look of its own set them: `"customIconColor":"#ffffff","iconColorValue":"#ffffff","customIconBackgroundColor":"#1d4ed8","iconBackgroundColorValue":"#1d4ed8"`.

### latest-posts

```html
<!-- wp:latest-posts {"postsToShow":3,"displayPostDate":true,"displayFeaturedImage":true,"featuredImageSizeSlug":"medium","layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}} /-->
```

Shows the newest posts of the site and keeps itself up to date. One category: `"categories":[{"id":4}]`, only with an ID from the user.

### more, nextpage, shortcode

```html
<!-- wp:more --><!--more--><!-- /wp:more -->

<!-- wp:nextpage --><!--nextpage--><!-- /wp:nextpage -->

<!-- wp:shortcode -->[gallery ids="1,2,3"]<!-- /wp:shortcode -->
```

`more` ends the preview on the blog page. `nextpage` splits a post into pages. Write a shortcode only when the user gave it to you.

### html

The last resort, for a layout or effect that no block can do. Native blocks sit inside it, and every CSS selector starts with a class of this section, because the CSS also applies in the editor:

```html
<!-- wp:html -->
<style data-wp-block-html="css">
.price-ribbon { box-sizing: border-box; position: relative; border: 1px solid #e5e7eb; padding: 32px; }
.price-ribbon::before { content: "Popular"; position: absolute; top: 0; right: 16px; background: #111827; color: #ffffff; padding: 4px 12px; }
</style>
<div class="price-ribbon">
<!-- wp:heading {"level":3} --><h3>Team</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Everything in Basic, for ten people.</p><!-- /wp:paragraph -->
</div>
<!-- /wp:html -->
```

Only administrators and editors can save `<style>`, `<script>`, `<svg>`, `<iframe>` and form tags; on a multisite network only the network administrator. For everybody else WordPress removes the tags, and the CSS then shows as text on the page.
