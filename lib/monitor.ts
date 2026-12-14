import {normalize} from "./civic";
import type {Notice} from "./preferences";

export type TrackedBill={href:string;title:string;subtitle:string;date:string;stage:string};

export function matchingBills(bills:TrackedBill[], phrases:string[], today:string):Notice[]{
  const needles=phrases.map(normalize).filter(term=>term.length>=3);
  if(!needles.length)return [];
  return bills.flatMap(bill=>{
    if(!bill.date||bill.date>today)return [];
    const title=normalize(bill.title);
    const matches=needles.filter(term=>title.includes(term));
    if(!matches.length)return [];
    return [{
      key:"monitor:"+bill.href+":"+bill.stage,kind:"monitor" as const,
      href:bill.href,title:bill.title,date:today,subtitle:bill.subtitle
    }];
  });
}
