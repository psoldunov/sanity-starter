import { defineContainer } from '@portabletext/editor';
import type { PortableTextPluginsProps } from 'sanity';

/**
 * Binds the editor's table plugin to the type and field names in
 * `objects/table.ts`. The `table` role keeps the plugin's default, which already
 * reads `table.rows`.
 *
 * @remarks At module scope: a new object re-registers the plugin on every render.
 */
const tableContainers = {
	row: defineContainer({ type: 'tableRow', arrayField: 'cells' }),
	cell: defineContainer({ type: 'tableCell', arrayField: 'content' }),
};

/**
 * Switches on inline table editing, which Sanity leaves off by default.
 *
 * @param props - The editor's plugin props.
 * @returns The default plugins with tables added.
 */
function renderTablePlugins(props: PortableTextPluginsProps) {
	return props.renderDefault({
		...props,
		plugins: {
			...props.plugins,
			table: { enabled: true, containers: tableContainers },
		},
	});
}

/** Plugin configuration for an array field that includes the registered `table` type. */
export const TABLE_COMPONENTS = {
	portableText: { plugins: renderTablePlugins },
};
