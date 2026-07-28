import { isSpreadsheetFile } from '../spreadsheet/parseSpreadsheet';

/**
 * Central file-type gate for the statement upload widget (file picker,
 * click-to-choose, and drag-and-drop): the single place that decides
 * whether a dropped file is a PDF, a spreadsheet, an image, or something we
 * can't read at all. Before this module existed, the check lived only in
 * the click handler as a single condition
 * (`file.type !== 'application/pdf'`) that silently rejected everything
 * else — including photos, which is the realistic case (someone
 * photographs the statement with their phone).
 *
 * We deliberately list every accepted image MIME type instead of the
 * shorthand `image/*`: HEIC/HEIF — the default photo format on iPhones —
 * decodes in neither `<canvas>` (Chrome/Firefox, which never added a HEIC
 * codec) nor a server-side vision API. It is still classified as `'image'`
 * here rather than `'unsupported'` so the caller can show a specific,
 * actionable message ("send it as a JPG") instead of a generic "can't read
 * this file" one. We do not bundle a HEIC→JPEG decoder: the available WASM
 * libraries are all over a megabyte, too heavy for a check that has to
 * load fast on a mobile connection.
 */

export type FileKind = 'pdf' | 'spreadsheet' | 'image' | 'unsupported';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
]);
const IMAGE_EXTENSION = /\.(jpe?g|png|webp|heic|heif)$/i;
const HEIC_EXTENSION = /\.hei[cf]$/i;
const PDF_EXTENSION = /\.pdf$/i;

/**
 * Explicit allowlist for the file picker's `accept` attribute — no
 * `image/*`, see the module comment for why. Extensions are listed
 * alongside MIME types because some sources (certain Android camera apps,
 * files dropped from a file manager) hand the browser an empty `type`.
 */
export const ACCEPT_ATTRIBUTE = [
  'application/pdf', '.pdf',
  '.xlsx', '.xls', '.csv',
  'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
  '.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif',
].join(',');

/**
 * True if the file is HEIC/HEIF by MIME type or extension — the format the
 * Camera app on iPhone saves photos in unless "Most Compatible" is set.
 */
export function isProbablyHeic(file: Pick<File, 'name' | 'type'>): boolean {
  return file.type === 'image/heic' || file.type === 'image/heif' || HEIC_EXTENSION.test(file.name);
}

/**
 * Classifies a file for the upload widget. Falls back to the file
 * extension whenever the browser hands us an empty `type` (common for
 * HEIC and for files coming from some file managers). Delegates to
 * `isSpreadsheetFile` for the spreadsheet case so there is exactly one
 * definition of "what counts as a spreadsheet" in the codebase.
 */
export function classifyFile(file: Pick<File, 'name' | 'type'>): FileKind {
  if (file.type === 'application/pdf' || PDF_EXTENSION.test(file.name)) return 'pdf';
  if (isSpreadsheetFile(file as File)) return 'spreadsheet';
  if (IMAGE_MIME_TYPES.has(file.type) || IMAGE_EXTENSION.test(file.name)) return 'image';
  return 'unsupported';
}
