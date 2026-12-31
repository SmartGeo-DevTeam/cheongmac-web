'use client';
import {createContext,useContext,type ReactNode} from 'react';
import type {Info} from '@/app/_lib/hospital/model';
const Context=createContext<Info|null>(null);
export function HospitalProvider({info,children}:{info:Info;children:ReactNode}){
 return <Context.Provider value={info}>{children}</Context.Provider>;
}
export function useHospital(){
 const value=useContext(Context);
 if(!value)throw Error('HospitalProvider missing');
 return value;
}
export function HospitalName(){return <>{useHospital().name}</>}
