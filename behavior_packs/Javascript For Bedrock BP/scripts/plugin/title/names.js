/** `minecraft:ender_dragon` -> `Ender Dragon` */
export const formatName = (id) => {
   const parts = id.replace('minecraft:', '').split('_');
   let text = '';

   for (const part of parts) {
      if (!part) continue;
      if (text) text += ' ';
      text += part[0].toUpperCase() + part.slice(1);
   }

   return text;
};
