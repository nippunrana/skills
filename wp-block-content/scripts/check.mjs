#!/usr/bin/env node
/**
 * Checks a file of WordPress block markup with the editor code of the WordPress release itself.
 *
 *   node check.mjs post.txt             report only
 *   node check.mjs post.txt --fix       also rewrite the file exactly as WordPress would save it
 *   node check.mjs post.txt --preview   also write post-preview.html, which opens the post in a real WordPress
 *   node check.mjs post.txt --wp 7.2    check against WordPress 7.2 instead of 7.1
 *   node check.mjs post.txt --site https://example.com   also find the pictures that are in the media library of that site
 *
 * With --fix, settings only have to be in the block comment: WordPress's own code writes the matching
 * classes and inline styles. Exits with 1 when something must be fixed before the markup is delivered,
 * and with 2 when the check could not run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadEditor, RELEASES } from './engine.mjs';
import { fillFromLibrary } from './library.mjs';
import { lint } from './lint.mjs';
import { readComments } from './markup.mjs';
import { folderFor, savePictures, showPictures } from './pictures.mjs';
import { rebuild, toMarkup } from './rebuild.mjs';

const { values: options, positionals } = parseArgs( {
	allowPositionals: true,
	options: { fix: { type: 'boolean' }, preview: { type: 'boolean' }, wp: { type: 'string', default: '7.1' }, site: { type: 'string' } },
} );
const [ file ] = positionals;
if ( ! file || ! RELEASES[ options.wp ] ) {
	console.error( `Usage: node check.mjs <file> [--fix] [--preview] [--wp ${ Object.keys( RELEASES ).join( '|' ) }] [--site <address of the site>]` );
	process.exit( 2 );
}

// Prints a titled list; the same finding on several lines becomes one item.
function list( title, items ) {
	if ( ! items.length ) return;
	const lines = new Map();
	for ( const { line, text } of items ) lines.set( text, [ ...( lines.get( text ) ?? [] ), ...( line ? [ line ] : [] ) ] );
	console.log( `\n${ title }` );
	for ( const [ text, numbers ] of lines ) {
		const unique = [ ...new Set( numbers ) ];
		console.log( `  ${ unique.length ? `line ${ unique.join( ', ' ) }: ` : '' }${ text }` );
	}
}

// Finds a block that WordPress's own validator would still reject.
function findInvalid( blocks ) {
	for ( const block of blocks ) {
		const invalid = block.isValid ? findInvalid( block.innerBlocks ) : block;
		if ( invalid ) return invalid;
	}
}

function writePreview( content ) {
	const title = path.basename( file, path.extname( file ) );
	const target = path.join( path.dirname( file ), `${ title }-preview.html` );
	const encode = ( text ) => Buffer.from( text ).toString( 'base64' );
	const post = encode( JSON.stringify( { import_id: 71000, post_title: title, post_status: 'publish', post_content: content } ) );
	const blueprint = {
		landingPage: '/?p=71000',
		preferredVersions: { php: '8.3', wp: options.wp },
		steps: [
			{ step: 'login' },
			{ step: 'runPHP', code: `<?php require '/wordpress/wp-load.php'; wp_set_current_user( 1 ); wp_insert_post( wp_slash( json_decode( base64_decode( '${ post }' ), true ) ) );` },
		],
	};
	const address = `https://playground.wordpress.net/#${ encode( JSON.stringify( blueprint ) ) }`;
	fs.writeFileSync( target, `<!doctype html><meta charset="utf-8"><title>${ title }</title><script>location.replace(${ JSON.stringify( address ) })</script>\n` );
	console.log( `\nPreview: open ${ target } in a browser. It starts WordPress ${ options.wp } inside the browser and shows the post.` );
}

const source = fs.readFileSync( file, 'utf8' ).replace( /^\uFEFF/, '' ).replace( /\r\n/g, '\n' );
const { blocks: written, problems } = readComments( source );
if ( problems.length ) {
	// WordPress would read the rest of the document wrongly, so nothing else is worth reporting yet.
	list( 'MUST FIX: broken block comments', problems );
	process.exit( 1 );
}

const editor = await loadEditor( options.wp ).catch( ( { message } ) => {
	console.error( `The check cannot run. ${ message }\nTake the shapes from references/full-shapes.md and tell the user that the file was not checked.` );
	process.exit( 2 );
} );
const rebuilt = rebuild( source, written, editor );
const untouched = { blocks: rebuilt.blocks, found: [], unsure: [], missing: [] };
const library = options.site ? await fillFromLibrary( rebuilt.blocks, options.site, file ).catch( ( problem ) => ( { ...untouched, problem } ) ) : untouched;
const { blocks, failed: unread } = options.fix && ! library.problem ? await savePictures( library.blocks, file ) : { blocks: library.blocks, failed: [] };
const output = toMarkup( blocks, editor.wp.blocks );
const { lost } = rebuilt;
const { errors, warnings, external, imports, downloads, uploads, adminOnly, scripts } = lint( blocks, { ...editor, source, output } );
errors.push( ...unread );
if ( library.problem ) {
	const reason = library.problem.cause?.message || library.problem.message;
	errors.push( { text: `The media library of ${ options.site } cannot be read. ${ reason }. The user can send you the list or the IDs, see "Before pasting, all at once" in references/publish.md. Or run again without --site.` } );
}
const invalid = findInvalid( editor.wp.blocks.parse( output, { __unstableSkipMigrationLogs: true } ) );
if ( invalid ) errors.push( { text: `${ invalid.name } would still be invalid in the editor: ${ invalid.originalContent.slice( 0, 100 ) }` } );

const customHtml = written.filter( ( { name } ) => name === 'core/html' ).length;
console.log( `${ path.basename( file ) }: ${ written.length } blocks, ${ customHtml } of them Custom HTML, checked with WordPress ${ editor.tag }` );
list( 'MUST FIX: WordPress would drop this. Move it into the block settings, or delete it.', lost );
list( 'MUST FIX', errors );
list( 'CHECK', warnings );
list( 'CHECK: loaded from other servers on every visit. Replace it, unless the user asked for it.', external );
list( 'CHECK: found in the media library by the file name only. Compare with the source. If it is another picture, write its block again with the address from the source and without an ID, and run again without --site.', library.unsure );
list( `CHECK: not in the media library of ${ options.site }, or not visible to visitors`, library.missing );
if ( ! options.fix ) list( 'CHECK: pictures that WordPress cannot import. --fix saves them into a folder, to upload by hand', downloads );

const failed = lost.length + errors.length > 0;
if ( failed ) {
	console.log( `\n${ options.fix ? 'Not saved: fix' : 'Fix' } the MUST FIX points first, so nothing gets lost. references/blocks.md has the exact shape of every block.` );
} else if ( options.fix ) {
	fs.writeFileSync( file, output );
	console.log( "\nSaved in WordPress's own format. Every block is valid." );
} else {
	console.log( output.trim() === source.trim() ? '\nEvery block is valid.' : '\nWordPress would save this differently. Run again with --fix.' );
}

const folder = folderFor( file );
const isSaved = ( { text } ) => fs.existsSync( path.join( folder, text.replace( 'Upload: ', '' ) ) );
list( 'TELL THE USER: pictures from the media library. Nothing is left to do for them', library.found );
list( 'TELL THE USER: pictures on other servers. One click before publishing copies them into the media library', imports );
const maybeOwn = ! options.site && imports.find( ( { text } ) => text.includes( '/wp-content/uploads/' ) );
if ( maybeOwn ) {
	const { origin } = new URL( maybeOwn.text );
	console.log( `  Is ${ origin } the user's own site? Then run again with --site ${ origin }, or WordPress copies its own picture a second time.` );
}
list( `TELL THE USER: slots for the pictures in ${ folder }. Their alt text is inside the files, so it does not have to be typed`, uploads.filter( isSaved ) );
list( 'TELL THE USER: slots whose picture is still missing', uploads.filter( ( slot ) => ! isSaved( slot ) ) );
list( 'TELL THE USER: only administrators and editors can save this; WordPress strips it for authors and on multisite networks', adminOnly );
list( 'LOADS JAVASCRIPT', scripts );
if ( ! external.length ) console.log( `\nThe page loads nothing from other servers${ imports.length ? ' once those pictures are imported' : '' }.` );
if ( options.preview && ! failed ) writePreview( toMarkup( showPictures( blocks, file ), editor.wp.blocks ) );
process.exit( failed ? 1 : 0 );
