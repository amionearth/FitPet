export type ShopItem = { id: string; name: string; price: number; type: 'color'|'background'|'trail'|'accessory'; preview: string };
export const SHOP_ITEMS: ShopItem[] = [
  { id:'mint-coat', name:'Mint coat', price:50, type:'color', preview:'#b8e9a5' },
  { id:'sunset-coat', name:'Sunset coat', price:80, type:'color', preview:'#efad78' },
  { id:'violet-coat', name:'Violet coat', price:120, type:'color', preview:'#bba8ef' },
  { id:'sunset-sky', name:'Sunset scene', price:80, type:'background', preview:'linear-gradient(135deg,#ed9d73,#46324f)' },
  { id:'forest-home', name:'Forest home', price:120, type:'background', preview:'linear-gradient(135deg,#99bc70,#28473d)' },
  { id:'star-trail', name:'Stardust trail', price:150, type:'trail', preview:'✦ ✧ ✦' },
  { id:'leaf-pin', name:'Leaf pin', price:100, type:'accessory', preview:'🍃' },
  { id:'comet-crown', name:'Comet crown', price:180, type:'accessory', preview:'☄️' },
];
