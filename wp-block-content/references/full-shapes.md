# Full shapes: only when the checker cannot run

Without `scripts/check.mjs` nobody completes the HTML for you. WordPress compares it with the settings in the comment, and one missing class makes the block invalid. So copy the shapes below with every class and inline style, and change only text, addresses and values. The order of classes and styles does not matter. Keep settings to the ones in this table, because each needs its exact counterpart in the HTML:

| Setting in the comment | In the HTML, on the block's outer tag |
|---|---|
| `"align":"full"` | class `alignfull` |
| `"anchor":"pricing"` | `id="pricing"` |
| `"className":"is-style-wide"` | the same class |
| `"style":{"color":{"text":"#fff"}}` | class `has-text-color`, style `color:#fff` |
| `"style":{"color":{"background":"#111"}}` | class `has-background`, style `background-color:#111` |
| `"style":{"color":{"gradient":"…"}}` | class `has-background`, style `background:…` |
| `"style":{"elements":{"link":…}}` | class `has-link-color`; nothing for `heading` |
| `"style":{"typography":{"textAlign":"center"}}` | class `has-text-align-center` |
| `"style":{"typography":{"fontSize":"48px","fontWeight":"600"}}` | style `font-size:48px;font-weight:600`, and so on |
| `"style":{"spacing":{"padding":{"top":"32px"}}}` | style `padding-top:32px` |
| `"style":{"border":{"radius":"8px","width":"1px","color":"#ddd","style":"solid"}}` | class `has-border-color`, style `border-color:#ddd;border-style:solid;border-width:1px;border-radius:8px` |
| `"style":{"shadow":"0 1px 2px #0003"}` | style `box-shadow:0 1px 2px #0003` |
| `"style":{"css":"gap: 24px;"}` (next to `blockGap` in rows and grids, for themes that ignore it) | class `has-custom-css` |
| `"id":123` of a picture (`"mediaId"` in `media-text`) | class `wp-image-123` on the `<img>`, in `media-text` also `size-full` |
| `layout`, `metadata`, `blockGap`, `"@mobile"`, `"@tablet"`, `":hover"` | nothing: WordPress adds these when it shows the page |

What the checker does otherwise, and you have to do or say now:

- In a section with a background, set `"elements":{"heading":{"color":{"text":"…"}},"link":{"color":{"text":"…"}}}` yourself.
- The CSS that keeps the theme out is missing. Tell the user that headings, lists and buttons can look like their theme until somebody runs the checker.
- A picture whose web address does not end in `.jpg`, `.png` or the like cannot be imported with one click, and a file from the computer or a `data:` address does not work at all. Make an upload slot of it, and give the user its address and alt text.
- In a `cover` with an upload slot write `"dimRatio":99` instead of 100. As soon as a picture is chosen, WordPress turns 100 into 50, and the photo shines through too much.
- A picture that the user has uploaded already needs its ID. Open `https://their-site.com/?rest_route=/wp/v2/media&search=team` for `team.jpg`, or ask the user to. `source_url` and `id` in the answer belong into the block.

This file is written by `scripts/full-shapes.mjs` from the examples in `blocks.md`.

## paragraph

```html
<!-- wp:paragraph -->
<p>Plain text with <strong>bold</strong>, <em>italic</em>, <code>code</code>, <a href="https://example.com/guide">a link</a> and a<br>line break.</p>
<!-- /wp:paragraph -->
```

## heading

```html
<!-- wp:heading {"level":3,"anchor":"setup"} -->
<h3 id="setup" class="wp-block-heading">Set it up</h3>
<!-- /wp:heading -->
```

## list

```html
<!-- wp:list -->
<ul class="wp-block-list"><!-- wp:list-item -->
<li>First point</li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li>Second point<!-- wp:list -->
<ul class="wp-block-list"><!-- wp:list-item -->
<li>A detail</li>
<!-- /wp:list-item --></ul>
<!-- /wp:list --></li>
<!-- /wp:list-item --></ul>
<!-- /wp:list -->
```

```html
<!-- wp:list {"ordered":true} -->
<ol class="wp-block-list"><!-- wp:list-item {"anchor":"note-1"} -->
<li id="note-1">Survey among 80 readers, May 2026.</li>
<!-- /wp:list-item --></ol>
<!-- /wp:list -->
```

## quote and pullquote

```html
<!-- wp:quote -->
<blockquote class="wp-block-quote"><!-- wp:paragraph -->
<p>We cut the queue in half.</p>
<!-- /wp:paragraph --><cite>Ada Berg, clinic manager</cite></blockquote>
<!-- /wp:quote -->

<!-- wp:pullquote -->
<figure class="wp-block-pullquote"><blockquote><p>We cut the queue in half.</p></blockquote></figure>
<!-- /wp:pullquote -->
```

## code, preformatted, verse

```html
<!-- wp:code -->
<pre class="wp-block-code"><code>if ( count &lt; 3 ) {
	retry();
}</code></pre>
<!-- /wp:code -->
```

## table

```html
<!-- wp:table {"className":"is-style-stripes"} -->
<figure class="wp-block-table is-style-stripes"><table class="has-fixed-layout"><thead><tr><th class="has-text-align-left" data-align="left">Plan</th><th class="has-text-align-right" data-align="right">Price</th></tr></thead><tbody><tr><td>Basic</td><td class="has-text-align-right" data-align="right">€5</td></tr><tr><td>Team</td><td class="has-text-align-right" data-align="right">€12</td></tr></tbody></table><figcaption class="wp-element-caption">Price per person and month</figcaption></figure>
<!-- /wp:table -->
```

## math

```html
<!-- wp:math {"latex":"a^2+b^2=c^2"} -->
<div class="wp-block-math"><math display="block"><semantics><mrow><msup><mi>a</mi><mn>2</mn></msup><mo>+</mo><msup><mi>b</mi><mn>2</mn></msup><mo>=</mo><msup><mi>c</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">a^2+b^2=c^2</annotation></semantics></math></div>
<!-- /wp:math -->
```

## image

```html
<!-- wp:image -->
<figure class="wp-block-image"><img src="https://example.com/harbour.jpg" alt="Fishing boats in the harbour at dawn"/><figcaption class="wp-element-caption">The harbour, 5 a.m.</figcaption></figure>
<!-- /wp:image -->

<!-- wp:image {"aspectRatio":"3/2","scale":"cover","metadata":{"name":"Upload: team.jpg"}} -->
<figure class="wp-block-image"><img alt="" style="aspect-ratio:3/2;object-fit:cover"/></figure>
<!-- /wp:image -->
```

## gallery

```html
<!-- wp:gallery {"columns":3,"linkTo":"none","style":{"spacing":{"blockGap":"16px"},"css":"gap: 16px;"}} -->
<figure class="wp-block-gallery has-nested-images columns-3 is-cropped has-custom-css"><!-- wp:image -->
<figure class="wp-block-image"><img src="https://example.com/oven.jpg" alt="Bread in a stone oven"/></figure>
<!-- /wp:image -->

<!-- wp:image -->
<figure class="wp-block-image"><img src="https://example.com/shelf.jpg" alt="Loaves on a shelf"/></figure>
<!-- /wp:image -->

<!-- wp:image -->
<figure class="wp-block-image"><img src="https://example.com/shop.jpg" alt="The shop front"/></figure>
<!-- /wp:image --></figure>
<!-- /wp:gallery -->
```

## media-text

```html
<!-- wp:media-text {"mediaPosition":"right","mediaType":"image","mediaWidth":45,"verticalAlignment":"center"} -->
<div class="wp-block-media-text has-media-on-the-right is-stacked-on-mobile is-vertically-aligned-center" style="grid-template-columns:auto 45%"><div class="wp-block-media-text__content"><!-- wp:heading -->
<h2 class="wp-block-heading">Made by hand</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Every frame is cut and joined in our own workshop.</p>
<!-- /wp:paragraph --></div><figure class="wp-block-media-text__media"><img src="https://example.com/workshop.jpg" alt="Two people at a workbench"/></figure></div>
<!-- /wp:media-text -->
```

## cover

```html
<!-- wp:cover {"url":"https://example.com/coast.jpg","alt":"Cliffs above a grey sea","dimRatio":60,"customOverlayColor":"#0f172a","isUserOverlayColor":true,"minHeight":60,"minHeightUnit":"vh","style":{"color":{"text":"#ffffff"},"spacing":{"padding":{"top":"64px","right":"24px","bottom":"64px","left":"24px"},"blockGap":"16px"},"elements":{"heading":{"color":{"text":"#ffffff"}},"link":{"color":{"text":"#ffffff"}}},"css":"\u002d\u002dwp\u002d\u002dstyle\u002d\u002dcolor\u002d\u002dlink: currentcolor; /* Keeps the colours of the theme out of this box. */ \u0026 :where(:is(p,ul,ol,li,dl,dt,dd,table,td,th,blockquote,figure,pre,cite,figcaption:not(.wp-block-gallery .wp-block-image figcaption),strong,b,em,i,small,abbr,details,summary,thead,tbody,tfoot,tr,.wp-block-accordion-heading__toggle,.wp-block-tab-list button,.wp-block-tab-panel):not(.has-text-color,.wp-social-link)){color:inherit !important} \u0026 :where(:is(p,ul,ol,li,dl,dt,dd,table,td,th,blockquote,figure,pre,cite,figcaption:not(.wp-block-gallery .wp-block-image figcaption),strong,b,em,i,small,abbr,details,summary,thead,tbody,tfoot,tr,.wp-block-accordion-heading__toggle,.wp-block-tab-list button,.wp-block-tab-panel):not(.has-background,[style*=background],.wp-social-link)){background:none !important} \u0026 :where(:is(h1,h2,h3,h4,h5,h6):not(.has-text-color)){color:var(\u002d\u002dwpbc-heading,inherit) !important} \u0026 :where(:is(h1,h2,h3,h4,h5,h6):not(.has-background,[style*=background])){background:none !important} \u0026 :where(:is(a):not(.wp-element-button,.wp-block-social-links *,.has-link-color:not(.has-custom-css,.has-custom-css\u003etable) *)){color:var(\u002d\u002dwp\u002d\u002dstyle\u002d\u002dcolor\u002d\u002dlink,inherit) !important;background:none !important} \u0026 :where(:is(code,kbd)){color:inherit !important;background:color-mix(in srgb,currentcolor 10%,#0000) !important} \u0026 :where(:is(pre code)){background:none !important} /* End */"},"layout":{"type":"constrained","contentSize":"700px"}} -->
<div class="wp-block-cover has-custom-css has-text-color has-link-color" style="color:#ffffff;padding-top:64px;padding-right:24px;padding-bottom:64px;padding-left:24px;min-height:60vh"><img class="wp-block-cover__image-background" alt="Cliffs above a grey sea" src="https://example.com/coast.jpg" data-object-fit="cover"/><span aria-hidden="true" class="wp-block-cover__background has-background-dim-60 has-background-dim" style="background-color:#0f172a"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"style":{"typography":{"fontSize":"44px","fontWeight":"700","lineHeight":"1.15"}}} -->
<h2 class="wp-block-heading" style="font-size:44px;font-weight:700;line-height:1.15">Walk the coast path</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Nine stages, four days.</p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
```

## embed

```html
<!-- wp:image {"aspectRatio":"16/9","scale":"cover","linkDestination":"custom"} -->
<figure class="wp-block-image"><a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"><img src="https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" alt="Video: how the oven is built" style="aspect-ratio:16/9;object-fit:cover"/></a><figcaption class="wp-element-caption">Watch on YouTube (3 minutes)</figcaption></figure>
<!-- /wp:image -->
```

```html
<!-- wp:embed {"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","type":"video","providerNameSlug":"youtube","responsive":true,"className":"wp-embed-aspect-16-9 wp-has-aspect-ratio"} -->
<figure class="wp-block-embed is-type-video is-provider-youtube wp-block-embed-youtube wp-embed-aspect-16-9 wp-has-aspect-ratio"><div class="wp-block-embed__wrapper">
https://www.youtube.com/watch?v=dQw4w9WgXcQ
</div></figure>
<!-- /wp:embed -->
```

## video, audio, file

```html
<!-- wp:video {"metadata":{"name":"Upload: tour.mp4"}} -->
<figure class="wp-block-video"><figcaption class="wp-element-caption">A two-minute tour</figcaption></figure>
<!-- /wp:video -->

<!-- wp:audio {"metadata":{"name":"Upload: episode-4.mp3"}} /-->

<!-- wp:file {"metadata":{"name":"Upload: price-list.pdf"}} /-->
```

## icon

```html
<!-- wp:icon {"icon":"core/check","ariaLabel":"Included","style":{"dimensions":{"width":"24px"},"color":{"text":"#15803d"}}} /-->
```

## group

```html
<!-- wp:group {"style":{"spacing":{"blockGap":"24px"},"css":"gap: 24px;"},"layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}} -->
<div class="wp-block-group has-custom-css"><!-- wp:group {"style":{"border":{"width":"1px","style":"solid","color":"#e5e7eb","radius":"12px"},"spacing":{"padding":{"top":"24px","right":"24px","bottom":"24px","left":"24px"},"margin":{"top":"0","right":"0","bottom":"0","left":"0"},"blockGap":"12px"},"css":"gap: 12px;"},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch","flexWrap":"nowrap"}} -->
<div class="wp-block-group has-border-color has-custom-css" style="border-color:#e5e7eb;border-style:solid;border-width:1px;border-radius:12px;margin-top:0;margin-right:0;margin-bottom:0;margin-left:0;padding-top:24px;padding-right:24px;padding-bottom:24px;padding-left:24px"><!-- wp:heading {"level":3,"style":{"typography":{"fontSize":"20px","fontWeight":"600"}}} -->
<h3 class="wp-block-heading" style="font-size:20px;font-weight:600">Open source</h3>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Read the code, change it, share it.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:group -->
```

## columns

```html
<!-- wp:columns {"verticalAlignment":"center","style":{"spacing":{"blockGap":"32px"},"css":"gap: 32px;"}} -->
<div class="wp-block-columns are-vertically-aligned-center has-custom-css"><!-- wp:column {"verticalAlignment":"center","width":"60%","style":{"spacing":{"blockGap":"16px"}}} -->
<div class="wp-block-column is-vertically-aligned-center" style="flex-basis:60%"><!-- wp:paragraph -->
<p>The wide side.</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph -->
<p>It holds two texts, 16px apart.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center","width":"40%"} -->
<div class="wp-block-column is-vertically-aligned-center" style="flex-basis:40%"><!-- wp:paragraph -->
<p>The narrow side.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
```

## separator and spacer

```html
<!-- wp:separator {"className":"is-style-wide"} -->
<hr class="wp-block-separator has-alpha-channel-opacity is-style-wide"/>
<!-- /wp:separator -->
```

## buttons

```html
<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://example.com/book">Book a table</a></div>
<!-- /wp:button -->

<!-- wp:button {"className":"is-style-outline"} -->
<div class="wp-block-button is-style-outline"><a class="wp-block-button__link wp-element-button" href="https://example.com/menu">See the menu</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
```

```html
<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button {"style":{"color":{"background":"#1d4ed8","text":"#ffffff"},"typography":{"fontSize":"16px","fontWeight":"600"},"spacing":{"padding":{"top":"12px","right":"24px","bottom":"12px","left":"24px"}},"border":{"radius":"8px"},":hover":{"color":{"background":"#1e3a8a","text":"#ffffff"}},":focus-visible":{"color":{"background":"#1e3a8a","text":"#ffffff"}}}} -->
<div class="wp-block-button"><a class="wp-block-button__link has-text-color has-background has-custom-font-size wp-element-button" href="https://example.com/book" style="border-radius:8px;color:#ffffff;background-color:#1d4ed8;padding-top:12px;padding-right:24px;padding-bottom:12px;padding-left:24px;font-size:16px;font-weight:600">Book a table</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
```

## accordion

```html
<!-- wp:accordion {"style":{"css":"\u0026 button { white-space: normal; }"}} -->
<div role="group" class="wp-block-accordion has-custom-css"><!-- wp:accordion-item -->
<div class="wp-block-accordion-item"><!-- wp:accordion-heading -->
<h3 class="wp-block-accordion-heading has-icon has-icon-right"><button type="button" class="wp-block-accordion-heading__toggle"><span class="wp-block-accordion-heading__toggle-title">Do you ship abroad?</span><span class="wp-block-accordion-heading__toggle-icon" aria-hidden="true">+</span></button></h3>
<!-- /wp:accordion-heading -->

<!-- wp:accordion-panel -->
<div role="region" class="wp-block-accordion-panel"><!-- wp:paragraph -->
<p>Yes, to all of Europe.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:accordion-panel --></div>
<!-- /wp:accordion-item -->

<!-- wp:accordion-item -->
<div class="wp-block-accordion-item"><!-- wp:accordion-heading -->
<h3 class="wp-block-accordion-heading has-icon has-icon-right"><button type="button" class="wp-block-accordion-heading__toggle"><span class="wp-block-accordion-heading__toggle-title">Can I return an order?</span><span class="wp-block-accordion-heading__toggle-icon" aria-hidden="true">+</span></button></h3>
<!-- /wp:accordion-heading -->

<!-- wp:accordion-panel -->
<div role="region" class="wp-block-accordion-panel"><!-- wp:paragraph -->
<p>Within 30 days.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:accordion-panel --></div>
<!-- /wp:accordion-item --></div>
<!-- /wp:accordion -->
```

## details

```html
<!-- wp:details -->
<details class="wp-block-details"><summary>How we measured this</summary><!-- wp:paragraph -->
<p>Ten runs on the same phone, median reported.</p>
<!-- /wp:paragraph --></details>
<!-- /wp:details -->
```

## tabs

```html
<!-- wp:tabs -->
<div class="wp-block-tabs"><!-- wp:tab-list -->
<div role="tablist" class="wp-block-tab-list"><button type="button" role="tab">macOS</button><button type="button" role="tab">Windows</button></div>
<!-- /wp:tab-list -->

<!-- wp:tab-panels -->
<div class="wp-block-tab-panels"><!-- wp:tab-panel {"label":"macOS"} -->
<section role="tabpanel" tabindex="0" class="wp-block-tab-panel"><!-- wp:paragraph -->
<p>Drag the app to Applications.</p>
<!-- /wp:paragraph --></section>
<!-- /wp:tab-panel -->

<!-- wp:tab-panel {"label":"Windows"} -->
<section role="tabpanel" tabindex="0" class="wp-block-tab-panel"><!-- wp:paragraph -->
<p>Run the installer.</p>
<!-- /wp:paragraph --></section>
<!-- /wp:tab-panel --></div>
<!-- /wp:tab-panels --></div>
<!-- /wp:tabs -->
```

## social-links

```html
<!-- wp:social-links {"className":"is-style-logos-only"} -->
<ul class="wp-block-social-links is-style-logos-only"><!-- wp:social-link {"url":"https://github.com/WordPress","service":"github"} /-->

<!-- wp:social-link {"url":"https://mastodon.social/@WordPress","service":"mastodon"} /--></ul>
<!-- /wp:social-links -->
```

## latest-posts

```html
<!-- wp:latest-posts {"postsToShow":3,"displayPostDate":true,"displayFeaturedImage":true,"featuredImageSizeSlug":"medium","layout":{"type":"grid","columnCount":3,"minimumColumnWidth":"260px"}} /-->
```

## more, nextpage, shortcode

```html
<!-- wp:more -->
<!--more-->
<!-- /wp:more -->

<!-- wp:nextpage -->
<!--nextpage-->
<!-- /wp:nextpage -->

<!-- wp:shortcode -->
[gallery ids="1,2,3"]
<!-- /wp:shortcode -->
```

## html

```html
<!-- wp:html -->
<style data-wp-block-html="css">
.price-ribbon { box-sizing: border-box; position: relative; border: 1px solid #e5e7eb; padding: 32px; }
.price-ribbon::before { content: "Popular"; position: absolute; top: 0; right: 16px; background: #111827; color: #ffffff; padding: 4px 12px; }
</style>
<div class="price-ribbon">
<!-- wp:heading {"level":3} -->
<h3 class="wp-block-heading">Team</h3>
<!-- /wp:heading -->
<!-- wp:paragraph -->
<p>Everything in Basic, for ten people.</p>
<!-- /wp:paragraph -->
</div>
<!-- /wp:html -->
```
