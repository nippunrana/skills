# Design: carrying a look over into block settings

For every source with a design of its own, an article as well as a landing page. Text without a design needs none of this.

**Contents**
- [Work order](#work-order)
- [From CSS to settings](#from-css-to-settings)
- [Colours](#colours)
- [Phones and tablets](#phones-and-tablets)
- [Shapes for common sections](#shapes-for-common-sections)
- [What to do with things blocks do not have](#what-to-do-with-things-blocks-do-not-have)
- [When settings are not enough](#when-settings-are-not-enough)
- [Only from WordPress 7.2](#only-from-wordpress-72)

## Work order

1. **Write down the design's constants:** colours, text size and line height, size and weight of every heading level, corner radius, borders, shadows, padding of the sections, gaps. Use the same values everywhere.
2. **One group around everything holds the look of the page.** Its background, text colour, `fontSize` and `lineHeight` together switch on the CSS that keeps the theme out, so leave none of them out. Add `fontWeight` if the running text is not 400. Put nothing beside this group: outside of it the theme decides.
   - An article: the group in `SKILL.md`, with the width of the text column as `contentSize`.
   - A page made of sections: the page group below, with `"layout":{"type":"default"}`, no padding and `"blockGap":"0"`, so that the sections touch.
3. **Each section is a plain group inside it,** with a name, its padding and the width of its content: `"layout":{"type":"constrained","contentSize":"1120px"}` for cards or columns, `"700px"` for text. It gets a background and a text colour only if they differ from the page. A hero with a picture is a `cover`.
   - Text that should be narrower than the cards goes into one group of its own with 700px (`"justifyContent":"left"` for a hero with text on the left). Do not nest a second one in it: GeneratePress moves every such level in by 40px.
   - Only the page group gets `"align":"full"`. Many themes ignore it, so give every section side padding, and make sure the page also looks right at 600px.
4. **Set every value that a theme would decide otherwise.** The checker names what is missing.
   - Heading, and the question of an accordion: `fontSize`, `fontWeight`, and `lineHeight` if it is not 1.25.
   - Button: background, text colour, padding, radius, `fontSize`, `fontWeight`.
   - Every block that holds others, such as a row, a grid, a single column, or a quote with its source: `blockGap`. It is not passed on: text in a column does not take the distance of the section.
   - Links, and headings with a colour of their own: once on the page group (`elements`). If the levels differ, such as green h2 and black h3, set it on each heading instead.
5. **Leave the font family to the theme.** A font from the design has to be installed in WordPress (Appearance → Fonts); name it in your notes instead of loading it.
6. **Convert `rem` and `em` to px.** 1rem is 16px, unless the design sets another size on `html`. Work out `clamp()` and `vw` for 1280px, and for 390px in `@mobile`.

```html
<!-- wp:group {"metadata":{"name":"Page"},"align":"full","style":{"color":{"background":"#ffffff","text":"#0f172a"},"elements":{"link":{"color":{"text":"#1d4ed8"}}},"typography":{"fontSize":"17px","lineHeight":"1.6"},"spacing":{"padding":{"top":"0","right":"0","bottom":"0","left":"0"},"margin":{"top":"0","bottom":"0"},"blockGap":"0"}},"layout":{"type":"default"}} --><div>
<!-- wp:group {"metadata":{"name":"About"},"style":{"spacing":{"padding":{"top":"64px","right":"24px","bottom":"64px","left":"24px"},"blockGap":"16px"}},"layout":{"type":"constrained","contentSize":"700px"}} --><div>
<!-- wp:heading {"style":{"typography":{"fontSize":"36px","fontWeight":"700"}}} --><h2>Who we are</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Four people and one workshop.</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
</div><!-- /wp:group -->
```

The sections in "Shapes for common sections" belong into this page group, too.

## From CSS to settings

Everything in the second column goes inside `"style":{…}`, unless it is marked *setting*.

| CSS | Block setting |
|---|---|
| `background` colour, `color` | `"color":{"background":"#f8fafc","text":"#0f172a"}` |
| gradient background | `"color":{"gradient":"linear-gradient(135deg,#1e3a8a 0%,#7c3aed 100%)"}` |
| gradient in the letters | 7.2: see the last section. 7.1: `"css":"background: linear-gradient(90deg,#1d4ed8 0%,#7c3aed 100%); background-clip: text; -webkit-background-clip: text; -webkit-text-fill-color: transparent;"` |
| link colour, heading colour | on a group: `"elements":{"link":{"color":{"text":"#1d4ed8"}},"heading":{"color":{"text":"#0f172a"}}}` |
| links without underline | on a group: `"css":"& a { text-decoration: none; }"` |
| `padding`, `margin` | `"spacing":{"padding":{"top":"64px","bottom":"64px"},"margin":{"top":"0"}}` |
| `gap`, distance between children | `"spacing":{"blockGap":"24px"}` |
| `border`, `border-radius` | `"border":{"width":"1px","style":"solid","color":"#e5e7eb","radius":"12px"}` |
| border on one side | `"border":{"left":{"width":"4px","style":"solid","color":"#1d4ed8"}}` |
| `box-shadow` | `"shadow":"0 10px 30px #0f172a1f"` |
| `font-size`, `font-weight`, `line-height`, `letter-spacing`, `text-transform`, `text-align` | `"typography":{"fontSize":"18px","fontWeight":"600","lineHeight":"1.4","letterSpacing":"0.08em","textTransform":"uppercase","textAlign":"center"}` |
| `text-shadow` | `"typography":{"textShadow":"0 1px 2px #00000080"}` |
| `max-width` of a container | *setting* `"layout":{"type":"constrained","contentSize":"700px"}` |
| `min-height` | `"dimensions":{"minHeight":"60vh"}` |
| `display: grid` | *setting* `"layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}` |
| `grid-column: span 2` (on the child) | `"layout":{"columnSpan":2}` |
| `display: flex` | *setting* `"layout":{"type":"flex","flexWrap":"wrap","justifyContent":"space-between","verticalAlignment":"center"}` |
| `flex: 1` (on the child) | `"layout":{"selfStretch":"fill"}`; fixed width: `{"selfStretch":"fixed","flexSize":"320px"}` |
| `columns: 2` | `"typography":{"textColumns":"2"}` |
| `position: sticky` (on a group) | `"position":{"type":"sticky","top":"0px"}` |
| `:hover`, `:focus-visible`, `:active` (buttons only) | `":hover":{"color":{"background":"#1e3a8a","text":"#ffffff"}}` |

- These settings work on nearly every block, also where the sidebar of the editor does not offer them. The checker says when one does nothing.
- Between the columns of a grid with `columnCount` and `minimumColumnWidth`, themes without block spacing show at most 24px.
- Normal text needs a contrast of 4.5:1 against its background, large headings 3:1. The checker measures hex pairs.

## Colours

- Every block with a background gets its text colour too. Where that differs from the text colour around it, as in a dark section, the headings and links inside take it over; for other colours there set `elements` on the section. Where the text colour stays the same, they keep the colours of the page group.
- A quote, table, accordion or caption inside takes the colours of its section, whatever the theme does with it.
- In a post that follows the theme, colours belong only into single boxes such as a tip. Keep tables, accordions, tabs and captions out of those boxes, because some themes colour them.

## Phones and tablets

`"@mobile"` (up to 480px) and `"@tablet"` (481 to 782px) sit inside `style` and hold the same settings. They override only what they name:

```html
<!-- wp:heading {"style":{"typography":{"fontSize":"48px","fontWeight":"700","lineHeight":"1.1"},"@tablet":{"typography":{"fontSize":"36px"}},"@mobile":{"typography":{"fontSize":"28px"}}}} --><h2>Quiet by design</h2><!-- /wp:heading -->
```

They work for colour, typography, spacing, border, shadow, minimum height, button width and grid columns. For `css` they work from 7.2 on.

- Sizes do not shrink by themselves. For HTML, set what its media queries say. Where they say nothing, the size stays the same on phones, as in the design. A picture shows no phone: there, choose smaller values for headings above about 32px and padding above about 48px.
- Grids with `minimumColumnWidth`, `columns` and `media-text` adapt by themselves.
- Hide a block on phones: `"metadata":{"blockVisibility":{"viewport":{"mobile":false}}}`. It is still downloaded, so do not use it to keep two versions of the same content.

## Shapes for common sections

**Hero without a picture.** With a picture, use `cover` (see `blocks.md`). The headline is an h2 here. The page gets its own short title, and `publish.md` says how the user hides it.

```html
<!-- wp:group {"metadata":{"name":"Hero"},"style":{"color":{"gradient":"linear-gradient(135deg,#0f172a 0%,#1e3a8a 100%)","text":"#ffffff"},"spacing":{"padding":{"top":"96px","right":"24px","bottom":"96px","left":"24px"},"blockGap":"24px"},"@mobile":{"spacing":{"padding":{"top":"56px","bottom":"56px"}}}},"layout":{"type":"constrained","contentSize":"700px"}} --><div>
<!-- wp:paragraph {"style":{"typography":{"textAlign":"center","textTransform":"uppercase","letterSpacing":"0.08em","fontSize":"14px","fontWeight":"600"}}} --><p>For small teams</p><!-- /wp:paragraph -->
<!-- wp:heading {"style":{"typography":{"textAlign":"center","fontSize":"48px","fontWeight":"700","lineHeight":"1.1"},"@mobile":{"typography":{"fontSize":"32px"}}}} --><h2>Plan the week in ten minutes</h2><!-- /wp:heading -->
<!-- wp:paragraph {"style":{"typography":{"textAlign":"center"}}} --><p>One board, one list, no meetings about meetings.</p><!-- /wp:paragraph -->
<!-- wp:buttons {"style":{"spacing":{"blockGap":"12px"}},"layout":{"type":"flex","justifyContent":"center"}} --><div>
<!-- wp:button {"url":"https://example.com/try","text":"Try it","style":{"color":{"background":"#ffffff","text":"#0f172a"},"typography":{"fontSize":"16px","fontWeight":"600"},"spacing":{"padding":{"top":"12px","right":"24px","bottom":"12px","left":"24px"}},"border":{"radius":"8px"},":hover":{"color":{"background":"#dbeafe","text":"#0f172a"}}}} /-->
</div><!-- /wp:buttons -->
</div><!-- /wp:group -->
```

**Section with cards.** Grid cards in one row get the same height. Each card is a vertical stack with zero margins, because only that keeps its width, padding and distances in every theme.

```html
<!-- wp:group {"metadata":{"name":"Features"},"style":{"color":{"background":"#f8fafc","text":"#0f172a"},"spacing":{"padding":{"top":"64px","right":"24px","bottom":"64px","left":"24px"},"blockGap":"40px"}},"layout":{"type":"constrained","contentSize":"1120px"}} --><div>
<!-- wp:heading {"style":{"typography":{"textAlign":"center","fontSize":"36px","fontWeight":"700"}}} --><h2>What you get</h2><!-- /wp:heading -->
<!-- wp:group {"style":{"spacing":{"blockGap":"24px"}},"layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}} --><div>
<!-- wp:group {"metadata":{"name":"Card"},"style":{"color":{"background":"#ffffff","text":"#0f172a"},"border":{"radius":"12px"},"shadow":"0 1px 3px #0f172a1f","spacing":{"padding":{"top":"24px","right":"24px","bottom":"24px","left":"24px"},"margin":{"top":"0","right":"0","bottom":"0","left":"0"},"blockGap":"12px"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}} --><div>
<!-- wp:icon {"icon":"core/calendar","style":{"dimensions":{"width":"28px"},"color":{"text":"#1d4ed8"}}} /-->
<!-- wp:heading {"level":3,"style":{"typography":{"fontSize":"20px","fontWeight":"600"}}} --><h3>One calendar</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Everybody sees the same week.</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
</div><!-- /wp:group -->
</div><!-- /wp:group -->
```

**Price card**, with a badge on its border, check marks, and the button at the bottom:

```html
<!-- wp:group {"metadata":{"name":"Plan: Team"},"style":{"color":{"background":"#ffffff","text":"#0f172a"},"border":{"width":"2px","style":"solid","color":"#1d4ed8","radius":"12px"},"spacing":{"padding":{"top":"32px","right":"24px","bottom":"32px","left":"24px"},"margin":{"top":"0","right":"0","bottom":"0","left":"0"},"blockGap":"12px"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}} --><div>
<!-- wp:group {"metadata":{"name":"Badge"},"style":{"spacing":{"margin":{"top":"-46px","bottom":"9px"}}},"layout":{"type":"flex","justifyContent":"center"}} --><div>
<!-- wp:paragraph {"style":{"color":{"background":"#1d4ed8","text":"#ffffff"},"typography":{"fontSize":"14px","lineHeight":"1.25"},"border":{"radius":"999px"},"spacing":{"padding":{"top":"4px","right":"12px","bottom":"4px","left":"12px"},"margin":{"top":"0","bottom":"0"}}}} --><p>Most popular</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
<!-- wp:heading {"level":3,"style":{"typography":{"fontSize":"20px","fontWeight":"600"}}} --><h3>Team</h3><!-- /wp:heading -->
<!-- wp:paragraph {"style":{"typography":{"fontSize":"36px","fontWeight":"700","lineHeight":"1.1"}}} --><p>€12</p><!-- /wp:paragraph -->
<!-- wp:list {"style":{"css":"& li { list-style-type: \"✓  \"; } & li::marker { color: #15803d; }","spacing":{"padding":{"left":"20px"}},"layout":{"selfStretch":"fill"}}} --><ul><li>Ten people</li><li>Shared calendar</li></ul><!-- /wp:list -->
<!-- wp:buttons --><div><!-- wp:button {"url":"https://example.com/team","text":"Choose Team","style":{"color":{"background":"#1d4ed8","text":"#ffffff"},"typography":{"fontSize":"16px","fontWeight":"600"},"spacing":{"padding":{"top":"12px","right":"24px","bottom":"12px","left":"24px"}},"border":{"radius":"8px"}}} /--></div><!-- /wp:buttons -->
</div><!-- /wp:group -->
```

- The badge's negative margin is the card's top padding plus half the height of the badge. Leave the badge group out in the other cards.
- `selfStretch` on the list pushes the buttons of all cards in a row to the same height.

**Tip, note or warning,** also in a post that follows the theme. The word says what it is, not only the colour.

```html
<!-- wp:group {"metadata":{"name":"Tip"},"style":{"color":{"background":"#eff6ff","text":"#1e293b"},"border":{"left":{"width":"4px","style":"solid","color":"#1d4ed8"}},"spacing":{"padding":{"top":"16px","right":"20px","bottom":"16px","left":"20px"},"blockGap":"8px"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}} --><div>
<!-- wp:paragraph --><p><strong>Tip:</strong> save the file before you change the settings.</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
```

**Icon and text in a row**, for feature lists with check marks:

```html
<!-- wp:group {"style":{"spacing":{"blockGap":"12px"}},"layout":{"type":"flex","flexWrap":"nowrap","verticalAlignment":"top"}} --><div>
<!-- wp:icon {"icon":"core/check","style":{"dimensions":{"width":"24px"},"color":{"text":"#15803d"}}} /-->
<!-- wp:paragraph {"style":{"layout":{"selfStretch":"fill"}}} --><p>Free updates for a year</p><!-- /wp:paragraph -->
</div><!-- /wp:group -->
```

For more than five or six such lines use a normal `list`: it is lighter and reads better aloud.

**Numbers.** A grid of groups; the number is a paragraph with a large font size, not a heading, and its label sits in the paragraph below it.

## What to do with things blocks do not have

| In the input | In the post |
|---|---|
| Slider, carousel | `gallery`, or a grid of cards. All content is visible, and no script is needed. |
| Accordion, tabs, toggle built with scripts | `accordion`, `tabs`, `details` |
| Pop-up with a larger picture | image with `"lightbox":{"enabled":true}` |
| Counters, scroll effects, parallax, typing effects | the final state, without motion |
| Form, newsletter box, search box | Text and heading stay; name the place for the user's form plugin. Never a dead form. |
| Video player, map, post from a social network | A picture or text with a link: see `embed` in `blocks.md` |
| Chart drawn by a script | A `table` with the values, or an upload slot for a picture of the chart |
| Inline SVG | `icon` if a name fits; otherwise an upload slot. WordPress core does not accept SVG uploads, so suggest PNG or WebP. |
| Emoji used as an icon | `icon` if a name fits, otherwise keep the emoji |
| Icon font | `icon` |
| Ribbon or badge on a card | A paragraph with background, text colour and `"radius":"999px"`, inside a group with `"layout":{"type":"flex"}` so that it is only as wide as its text. On the border of the card: see the price card above. |
| Table of contents | Only if the input has one: a `list` of links to the `anchor` of each heading |
| Teasers of the newest blog posts | `latest-posts`, which fills itself. Copied teasers would be out of date soon. |

## When settings are not enough

1. **A few lines of CSS for one block**, such as balanced lines or a list with own markers: `"style":{"css":"text-wrap: balance;"}`. Nested selectors start with `&`: `"& a { text-decoration-thickness: 2px; }"`. Media queries do not work in it.
2. **A whole layout**: the `html` block with scoped CSS and native blocks inside (see `blocks.md`). Media queries belong into its `<style>`.

First ask whether the reader would miss the effect. Usually a close match in plain settings is better than an exact copy that the user cannot edit.

## Only from WordPress 7.2

For a site on 7.2, checked with `--wp 7.2`. In 7.1 these do nothing:

| In the design | Setting inside `"style":{…}` |
|---|---|
| Gradient in the letters of a heading or paragraph | `"background":{"gradient":"linear-gradient(90deg,#1d4ed8 0%,#7c3aed 100%)","backgroundClip":"text"}` |
| CSS only for phones, for tablets, or for a button under the mouse | `"@mobile":{"css":"letter-spacing: 0;"}`, the same in `"@tablet"` and `":hover"` |
| Pictures in two colours, in `gallery`, `media-text` or `video` (in `image` and `cover` also in 7.1) | `"color":{"duotone":["#0f172a","#f8fafc"]}` |
| Coloured links in a table | `"elements":{"link":{"color":{"text":"#1d4ed8"}}}` on the table |
| Settings for phones on a single list item | `"@mobile":{…}` on `list-item` |

- A list can be wider than the text: *setting* `"align":"wide"`, only in a post that follows the theme.
- 47 more icons: see `icon` in `blocks.md`.
- For many settings that 7.1 only prints, the sidebar of 7.2 has controls, such as shadow, text shadow, minimum height, and separate gaps for rows and columns: `"blockGap":{"top":"40px","left":"16px"}`.
