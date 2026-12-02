/** Cuts a list to the page asked for in the address (?page=&size=); pair with <UrlPager>. */
export function pageOf<T>(list: T[], sp: Record<string, string | string[] | undefined>, prefix = '', defaultSize = 20) {
  const read = (k: string) => Number(Array.isArray(sp[k]) ? sp[k]![0] : sp[k]);
  const sizeAsked = read(`${prefix}size`);
  const size = [10, 20, 50, 100].includes(sizeAsked) ? sizeAsked : defaultSize;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(Math.max(1, Math.floor(read(`${prefix}page`)) || 1), pages);
  return { items: list.slice((page - 1) * size, page * size), pager: { page, size, total: list.length, prefix } };
}
