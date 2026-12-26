// North is up. Keep equal scale in both axes. Group consecutive grid squares into runs.
export function rainMap(grid, places, streets, maxima) {
  const ink='hsla(201,35%,19%,1)', blue='hsla(193,88%,35%,1)', navy='hsla(217,70%,28%,1)';
  const x=e=>e+966, y=n=>1340-n;
  const colors=['hsla(84,19%,88%,1)','hsla(32,13%,71%,1)','hsla(200,9%,57%,1)'];
  const layer=grid.map(c=>c.roof?1:c.land==='road'?2:0), paths=['','',''];
  for(let i=0;i<grid.length;) {
    const {e,n}=grid[i], l=layer[i]; let j=i+1;
    while(j<grid.length && grid[j].k===grid[j-1].k+2 && layer[j]===l) j++;
    paths[l]+='M'+x(e)+' '+(y(n)+1)+'v-'+(2*(j-i)); i=j;
  }
  const lines=paths.map((d,i)=>`<path d="${d}" stroke="${colors[i]}" stroke-width="2"/>`).join('\n');
  const label=(e,n,name)=>`<text x="${x(e)}" y="${y(n)}" font-size="31" font-weight="600">${name}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="1600" viewBox="0 0 1480 3200" font-family="system-ui,sans-serif" fill="${ink}">
<title>Where water may stand · State Bank to Lalbagh</title>
<desc>One hour of 120 mm/h rain with assumed drains. Points show repeated pooling under varied ground heights. A simulation only.</desc>
<rect width="1480" height="3200" fill="hsla(47,30%,97%,1)"/>
${lines}
${places.map(({e,n,share,mm})=>`<circle cx="${x(e)}" cy="${y(n)}" r="15" stroke="hsla(0,0%,100%,1)" stroke-width="4" fill="${share>=.8?navy:blue}"><title>${mm} mm at one hour · ${share*20}/20 runs · E ${e} N ${n} m</title></circle><path d="M${x(e)+16} ${y(n)}h60" stroke="${ink}" stroke-width="2"/><text x="${x(e)+87}" y="${y(n)+10}" font-size="32" fill="${ink}">${Math.round(share*20)}/20 · ${mm} mm</text>`).join('\n')}
${label(-690,1220,'Lalbagh')}${label(-869,-1240,'State Bank')}
${label(-698,400,'MG Road')}${label(-869,-144,'Govinda Pai Circle')}${label(-245,-370,'KS Rao Road')}${label(-280,-895,'Balmatta Road')}
${label(-410,-1190,'Maidan Road')}${label(-515,-1510,'Telecom House Road')}${label(-843,-1760,'Service Bus Stand Road')}
<g transform="translate(720 116)">
<text font-size="52" font-weight="650">Where water may stand</text>
<g font-size="32">
<text y="66">120 mm/h for one hour</text><text y="112">Assumed drains · estimated heights</text>
<circle cx="7" cy="197" r="9" fill="${navy}"/><text x="34" y="208">16–20 of 20 runs</text>
<circle cx="7" cy="254" r="9" fill="${blue}"/><text x="34" y="265">11–15 of 20 runs</text>
<text y="353">Peak depth by street</text>
${streets.map((s,i)=>`<text y="${412+i*51}">${s}</text><text x="618" y="${412+i*51}" text-anchor="end">${maxima[i].mm} mm</text>`).join('\n')}
<text y="850">Labels show depth at 60 min</text>
<path d="M0 952v14h200v-14 M360 975v-65l-12 20m12-20l12 20" fill="none" stroke="${ink}" stroke-width="4"/>
<text y="1010">200 m</text><text x="348" y="1010">N</text>
</g></g></svg>\n`;
}
