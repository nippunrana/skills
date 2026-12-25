#!/usr/bin/env node
/**
 * For maintainers: checks every HTML example in this skill with WordPress's own code and writes
 * references/full-shapes.md, the examples of references/blocks.md as WordPress would save them.
 * Run it after changing an example or a release in engine.mjs: node scripts/full-shapes.mjs
 */
import fs from 'node:fs';
import { loadEditor, RELEASES } from './engine.mjs';
import { lint } from './lint.mjs';
import { readComments } from './markup.mjs';
import { rebuild } from './rebuild.mjs';

const root = new URL( '../', import.meta.url );
const read = ( file ) => fs.readFileSync( new URL( file, root ), 'utf8' );
const EXAMPLE = /```html\n([^]*?)```/g;

function complete( source, editor ) {
	const { blocks: written, problems } = readComments( source );
	if ( problems.length ) return { mistakes: problems };
	const { blocks, lost } = rebuild( source, written, editor );
	const output = editor.wp.blocks.serialize( blocks );
	return { output, mistakes: [ ...lost, ...lint( blocks, { ...editor, source, output } ).errors ] };
}

const editors = await Promise.all( Object.keys( RELEASES ).map( loadEditor ) );
let failed = false;
for ( const file of [ 'SKILL.md', 'references/blocks.md', 'references/design.md' ] ) {
	const text = read( file );
	for ( const { 1: source, index } of text.matchAll( EXAMPLE ) ) {
		for ( const editor of editors ) {
			for ( const { text: mistake } of complete( source, editor ).mistakes ) {
				failed = true;
				console.log( `${ file }:${ text.slice( 0, index ).split( '\n' ).length } (WordPress ${ editor.tag }): ${ mistake }` );
			}
		}
	}
}
if ( failed ) process.exit( 1 );

const sections = read( 'references/blocks.md' )
	.split( /^(?=###? )/m )
	.filter( ( section ) => section.startsWith( '### ' ) )
	.map( ( section ) => {
		const shapes = [ ...section.matchAll( EXAMPLE ) ].map( ( [ , source ] ) => `\`\`\`html\n${ complete( source, editors[ 0 ] ).output }\n\`\`\`\n` );
		return `## ${ section.split( '\n' )[ 0 ].slice( 4 ) }\n\n${ shapes.join( '\n' ) }`;
	} );
const intro = read( 'references/full-shapes.md' ).split( /^## /m )[ 0 ];
fs.writeFileSync( new URL( 'references/full-shapes.md', root ), `${ intro }${ sections.join( '\n' ) }` );
console.log( `Every example is valid. Wrote ${ sections.length } sections to references/full-shapes.md.` );
process.exit( 0 );
