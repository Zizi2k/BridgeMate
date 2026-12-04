// Use an address when supplied; otherwise search the configured location name.
export function workLocationMapUrl(location:{name:string;address?:string|null}){
 const query=location.address?.trim()||location.name.trim();
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
}
