const $=id=>document.getElementById(id);
const form=$("searchForm"),input=$("cityInput"),status=$("status"),searchBtn=$("searchBtn");
const codes={0:["Clear sky","☀️"],1:["Mainly clear","🌤️"],2:["Partly cloudy","⛅"],3:["Overcast","☁️"],45:["Fog","🌫️"],48:["Rime fog","🌫️"],51:["Light drizzle","🌦️"],53:["Drizzle","🌦️"],55:["Heavy drizzle","🌧️"],56:["Freezing drizzle","🌧️"],57:["Heavy freezing drizzle","🌧️"],61:["Light rain","🌦️"],63:["Rain","🌧️"],65:["Heavy rain","🌧️"],66:["Freezing rain","🌧️"],67:["Heavy freezing rain","🌧️"],71:["Light snow","🌨️"],73:["Snow","🌨️"],75:["Heavy snow","❄️"],77:["Snow grains","❄️"],80:["Rain showers","🌦️"],81:["Showers","🌧️"],82:["Heavy showers","⛈️"],85:["Snow showers","🌨️"],86:["Heavy snow showers","❄️"],95:["Thunderstorm","⛈️"],96:["Thunderstorm with hail","⛈️"],99:["Severe thunderstorm","⛈️"]};
let unit="c",weather=null,place=null;
const info=c=>codes[c]||["Variable conditions","🌤️"];
const temp=n=>Math.round(unit==="c"?n:n*9/5+32);
const unitText=()=>unit==="c"?"°C":"°F";
const clock=s=>s?new Date(s).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):"--:--";
$("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("light");$("themeToggle").textContent=document.body.classList.contains("light")?"☾":"☼"});
document.querySelectorAll(".unit").forEach(b=>b.addEventListener("click",()=>{unit=b.dataset.unit;document.querySelectorAll(".unit").forEach(x=>x.classList.toggle("active",x===b));if(weather)render()}));
function msg(t,error=false){status.textContent=t;status.classList.toggle("error",error)}
async function loadCity(name){
 const g=await fetch("https://geocoding-api.open-meteo.com/v1/search?"+new URLSearchParams({name,count:1,language:"en",format:"json"}));
 if(!g.ok)throw Error("Could not search for that city.");
 const gd=await g.json();if(!gd.results?.length)throw Error("City not found. Check its spelling.");
 const p=gd.results[0];await loadCoords(p.latitude,p.longitude,p.name,[p.admin1,p.country].filter(Boolean).join(", "));
}
async function loadCoords(lat,lon,name,region=""){
 const params=new URLSearchParams({latitude:lat,longitude:lon,current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m",hourly:"temperature_2m,precipitation_probability,weather_code",daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",timezone:"auto",forecast_days:5});
 const r=await fetch("https://api.open-meteo.com/v1/forecast?"+params);if(!r.ok)throw Error("Weather data is temporarily unavailable.");
 weather=await r.json();place={name,region,lat,lon};render();addRecent(name);loadAir(lat,lon);
}
async function loadAir(lat,lon){
 try{
  const p=new URLSearchParams({latitude:lat,longitude:lon,current:"us_aqi,pm2_5,pm10,ozone",timezone:"auto"});
  const r=await fetch("https://air-quality-api.open-meteo.com/v1/air-quality?"+p);if(!r.ok)throw Error();
  const d=await r.json(),a=d.current.us_aqi;
  $("aqi").textContent=a??"--";$("pm25").textContent=d.current.pm2_5==null?"--":`${Math.round(d.current.pm2_5)} µg/m³`;
  $("pm10").textContent=d.current.pm10==null?"--":`${Math.round(d.current.pm10)} µg/m³`;
  $("ozone").textContent=d.current.ozone==null?"--":`${Math.round(d.current.ozone)} µg/m³`;
  let label="Good",advice="Air quality is generally satisfactory.";
  if(a>50){label="Moderate";advice="Sensitive people may wish to limit prolonged outdoor activity."}
  if(a>100){label="Unhealthy for sensitive groups";advice="Sensitive groups should reduce prolonged outdoor exertion."}
  if(a>150){label="Unhealthy";advice="Consider limiting prolonged outdoor activity."}
  if(a>200){label="Very unhealthy";advice="Avoid prolonged outdoor exertion where possible."}
  if(a>300){label="Hazardous";advice="Reduce outdoor exposure and follow local health guidance."}
  $("airText").textContent=label;$("airAdvice").textContent=advice;$("airBadge").textContent=label;
 }catch{$("airText").textContent="Unavailable";$("airAdvice").textContent="Air-quality data could not be loaded.";$("airBadge").textContent="Unavailable"}
}
function render(){
 const c=weather.current,d=weather.daily,[desc,icon]=info(c.weather_code);
 $("city").textContent=place.name;$("region").textContent=place.region||"Selected location";
 $("currentIcon").textContent=c.is_day?icon:(c.weather_code===0?"🌙":icon);
 $("temp").innerHTML=`${temp(c.temperature_2m)}<sup>${unitText()}</sup>`;
 $("condition").textContent=desc;$("feels").textContent=`Feels like ${temp(c.apparent_temperature)}${unitText()}`;
 $("dayState").textContent=c.is_day?"☀ Daytime":"☾ Nighttime";
 $("humidity").textContent=`${c.relative_humidity_2m}%`;$("wind").textContent=`${Math.round(c.wind_speed_10m)} km/h`;
 $("apparent").textContent=`${temp(c.apparent_temperature)}${unitText()}`;$("windDir").textContent=`${Math.round(c.wind_direction_10m)}°`;
 $("todayHigh").textContent=`${temp(d.temperature_2m_max[0])}°`;$("todayLow").textContent=`${temp(d.temperature_2m_min[0])}°`;
 $("daily").replaceChildren();
 d.time.forEach((date,i)=>{const [description,emoji]=info(d.weather_code[i]);const day=i===0?"Today":new Date(date+"T12:00:00").toLocaleDateString("en",{weekday:"short"});const row=document.createElement("div");row.className="day-row";row.innerHTML=`<span class="day-name">${day}</span><span class="day-icon" title="${description}">${emoji}</span><span class="day-desc">${description}</span><span class="day-temps">${temp(d.temperature_2m_max[i])}° <span>${temp(d.temperature_2m_min[i])}°</span></span>`;$("daily").append(row)});
 $("sunrise").textContent=clock(d.sunrise?.[0]);$("sunset").textContent=clock(d.sunset?.[0]);
 const uv=d.uv_index_max?.[0]??0;$("uv").textContent=uv;$("uvLevel").textContent=uv<3?"Low":uv<6?"Moderate":uv<8?"High":uv<11?"Very high":"Extreme";$("uvBar").style.width=`${Math.min(100,uv/11*100)}%`;
 renderHourly();renderTip(c.weather_code,c.is_day,uv,d.precipitation_probability_max?.[0]??0);
 msg(`Weather updated for ${place.name}.`);
}
function renderHourly(){
 const h=weather.hourly,now=new Date();let start=h.time.findIndex(t=>new Date(t)>=now);if(start<0)start=0;
 $("hourly").replaceChildren();
 for(let i=start;i<Math.min(start+24,h.time.length);i+=2){const [desc,emoji]=info(h.weather_code[i]);const time=new Date(h.time[i]).toLocaleTimeString([],{hour:"numeric"});const el=document.createElement("div");el.className="hour-item";el.innerHTML=`<small>${i===start?"Now":time}</small><span title="${desc}">${emoji}</span><b>${temp(h.temperature_2m[i])}°</b><em>☂ ${h.precipitation_probability[i]??0}%</em>`;$("hourly").append(el)}
}
function renderTip(code,isDay,uv,rain){
 let title="A little weather wisdom",text="Check the forecast before heading out and enjoy your day.";
 if(rain>=60){title="Rain may be on the way";text="There is a high chance of precipitation today. Consider carrying an umbrella."}
 else if(uv>=6){title="Be sun-smart today";text="The UV index is elevated. Seek shade during peak sunshine and consider sun protection."}
 else if([95,96,99].includes(code)){title="Stormy skies";text="Thunderstorm conditions are forecast. Stay indoors during lightning and follow local alerts."}
 else if(code>=71&&code<=86){title="A cooler, wetter day";text="Conditions may be cold or snowy. Dress for the weather and allow extra travel time."}
 else if(!isDay){title="Night-sky check";text="It is currently nighttime at this location. Check morning conditions before planning outdoor activities."}
 $("tipTitle").textContent=title;$("tipText").textContent=text;
}
function readStore(key){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch{return []}}
function writeStore(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function addRecent(name){writeStore("skycastRecent",[name,...readStore("skycastRecent").filter(x=>x.toLowerCase()!==name.toLowerCase())].slice(0,6));drawChips()}
function drawChips(){
 drawList("recentCities",readStore("skycastRecent"),"No recent searches yet.");
 drawList("savedCities",readStore("skycastSaved"),"Save places you want to check quickly.");
}
function drawList(id,items,empty){
 const box=$(id);box.replaceChildren();if(!items.length){const s=document.createElement("span");s.className="muted";s.textContent=empty;box.append(s);return}
 items.forEach(name=>{const b=document.createElement("button");b.className="chip";b.textContent=name;b.addEventListener("click",()=>run(()=>loadCity(name)));box.append(b)});
}
function run(task){searchBtn.disabled=true;searchBtn.textContent="Loading…";msg("Gathering your weather details…");Promise.resolve().then(task).catch(e=>msg(e.message||"Something went wrong.",true)).finally(()=>{searchBtn.disabled=false;searchBtn.innerHTML='Search <span>↗</span>'})}
form.addEventListener("submit",e=>{e.preventDefault();const name=input.value.trim();if(name)run(()=>loadCity(name));else msg("Enter a city name to search.",true)});
$("locateBtn").addEventListener("click",()=>{if(!navigator.geolocation){msg("Location is not supported by this browser.",true);return}msg("Requesting your location…");navigator.geolocation.getCurrentPosition(p=>run(()=>loadCoords(p.coords.latitude,p.coords.longitude,"Your location")),()=>msg("Location permission was denied. Search for a city instead.",true),{timeout:10000})});
$("saveCity").addEventListener("click",()=>{if(!place){msg("Search for a city before saving it.",true);return}const saved=readStore("skycastSaved");if(saved.some(x=>x.toLowerCase()===place.name.toLowerCase())){msg("This city is already saved.");return}writeStore("skycastSaved",[place.name,...saved].slice(0,8));drawChips();msg(`${place.name} added to saved places.`)});
$("clearRecent").addEventListener("click",()=>{writeStore("skycastRecent",[]);drawChips()});
drawChips();run(()=>loadCity("Nagpur"));
