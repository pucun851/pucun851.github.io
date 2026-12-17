import { createCosmos } from "./cosmos.js";
const canvas=document.querySelector("#cosmos");
const cosmos=createCosmos(canvas);
window.addEventListener("pagehide",()=>cosmos?.destroy?.(),{once:true});
