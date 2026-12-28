-- Ejecutar en Supabase > SQL Editor. Baterías, volúmenes, presets, equipo azul y links editables desde el panel.
-- Requiere la tabla "editores" (supabase.sql). Volver a ejecutarlo NO borra lo que ya haya cambiado.
create table if not exists public.contenido (
  clave text primary key check (clave in ('baterias', 'volumenes', 'presets')),
  valor jsonb not null
);
alter table public.contenido drop constraint if exists contenido_clave_check;
alter table public.contenido add constraint contenido_clave_check check (clave in ('baterias', 'volumenes', 'presets', 'azul'));
alter table public.contenido enable row level security;
grant select on public.contenido to anon, authenticated;
grant insert, update on public.contenido to authenticated;

drop policy if exists "ver contenido" on public.contenido;
drop policy if exists "editar contenido" on public.contenido;
create policy "ver contenido" on public.contenido for select to anon, authenticated using (true);
create policy "editar contenido" on public.contenido for all to authenticated
  using (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'));

insert into public.contenido (clave, valor) values
('baterias', $aw${
 "personas": [
  {
   "nombre": "Alejandra",
   "baterias": "C · D",
   "color": "#e9ccff"
  },
  {
   "nombre": "Brittany",
   "baterias": "E · F",
   "color": "#55db9c"
  },
  {
   "nombre": "José B",
   "baterias": "G · H",
   "color": "#ffd731"
  },
  {
   "nombre": "Gracia",
   "baterias": "I · J",
   "color": "#ffffff"
  },
  {
   "nombre": "Cristian",
   "baterias": "K · L",
   "color": "#ffb59a"
  },
  {
   "nombre": "Jeremy",
   "baterias": "M · N",
   "color": "#c8c2ff"
  }
 ],
 "repuesto": {
  "titulo": "Equipo Azul · repuesto",
  "texto": "Sin asignación fija: cualquier batería que comience con R.",
  "codigos": "R1 R2 R3…"
 }
}$aw$),
('volumenes', $aw$[
 {
  "nombre": "Interfaz de secuencia",
  "valor": "50%"
 },
 {
  "nombre": "Laptop secuencia",
  "valor": "100%"
 },
 {
  "nombre": "Drumpad",
  "valor": "50%"
 },
 {
  "nombre": "Piano, volumen general",
  "valor": "50%"
 },
 {
  "nombre": "Piano, fader 1",
  "valor": "100%"
 },
 {
  "nombre": "Monitores personales",
  "valor": "80%"
 },
 {
  "nombre": "Pedalera de guitarra",
  "valor": "50%"
 },
 {
  "nombre": "Pedalera de bajo",
  "valor": "Por definir"
 }
]$aw$),
('presets', $aw$[
 {
  "titulo": "Bajo · Zoom B3n",
  "color": "#ffd731",
  "texto": "# Patch 1: WRSHP HI-FI\n\nPrincipal: worship con cuerpo y nitidez. Para baladas, adoración, versos y coros modernos. 7 espacios, ~69% de DSP.\n\n**Orden de la cadena (izquierda → derecha)**\n\n1. **BlackOpt** (compresor): Comp 42 · Lo 52 · Hi 58 · VOL 65\n  Si no lo tienes, usa **OptComp**: Drive 4 · Lo 52 · Hi 58 · Output 55\n2. **Exciter**: Bass 22 · Treble 28 · VOL 50\n3. **AG 750**: Bass 54 · MID 60 · Treble 46 · Gain 35 · Bright Off · Deep On · VOL 52\n4. **AG4x10TW**: DYN20 72 · DYN57 48 · Bottom 45 · Balance 60\n5. **BassPEQ**: FREQ 250 Hz · Q 2.0 · Gain -3.5 dB · VOL 65\n  Si suena con \"barro\", prueba entre 220 y 280 Hz.\n6. **Ba Octave** (APAGADO; actívalo en coros grandes o puentes): Oct 28 · Lo 55 · Hi 15 · Dry 100\n  Opciones: BassStCho suave para intros, o ZNR al inicio de la cadena (modo GTRIN, umbral bajo) si hay zumbido.\n\n**Patch Level global: 75 – 80**"
 },
 {
  "titulo": "Piano · Yamaha MODX7",
  "color": "#e9ccff",
  "texto": "# 1. Faders (1 sola Performance)\n\nBotones junto a los faders en PART y en 1–4.\n\n- **Fader 1:** CFX Concert (Piano > Acoustic), volumen 100 – 115. Piano principal.\n- **Fader 2:** Nu Warm Pad (Pad/Choir > Warm), volumen 55 – 70. Cama cálida.\n- **Fader 3 (opcional):** Ethereal u Ocean Pad, en 0; súbelo en coros a 40 – 65. Note Shift +12.\n- **Fader 4:** vacío.\n\nOtras opciones de piano: **CFX Stage** (corta más al frente) o **S700 for Montage** (medios más gruesos).\n\n**Cómo armarlo**\n\n1. Carga la Performance CFX Concert.\n2. En HOME, toca + en Part 2 y busca Nu Warm Pad. Si usas Part 3, agrega Ethereal u Ocean Pad y ve a [EDIT] > Part Settings > Pitch > Note Shift = +12.\n3. Revisa que KBD CTRL esté en verde en Part 1 y 2 (y 3 si lo usas).\n\n# 2. Ajustes para el sonido Bethel / Elevation\n\n**A. Piano (Part 1)**\n\n- [UTILITY] > Settings > Sound > Velocity Curve: Hard o Wide si suena muy brillante al tocar fuerte; Normal si tocas suave.\n- [EDIT] > EQ: Low Gain -2 a -3 dB · High Gain -1 a -2 dB\n- Versos íntimos: baja un poco TONE > Cutoff.\n\n**B. Pad (Part 2)**\n\n- Cierra TONE > Cutoff hasta que no tape el piano ni las voces.\n- EQ: Low Gain -2 a -4 dB\n- EG/FX > Release: +10 a +25\n\n**C. Reverb y Delay ([EDIT] > Common > Effect)**\n\n- Reverb HD Hall (Large Hall): Rev Time 4.5 – 6.0 s · Initial Delay 35 – 50 ms · High Ratio 0.6 – 0.8\n- Delay (Tempo Cross Delay o Analog Delay Modern): corchea con puntillo (dotted 8th); ajusta con [TAP].\n- Envíos ([EDIT] > Effect > Routing):\n  Part 1: Rev 30 – 45 · Var 15 – 25\n  Part 2: Rev 65 – 85 · Var 0 – 15\n  Part 3: Rev 85 – 110 · Var 20 – 30"
 },
 {
  "titulo": "Guitarra · Line 6 HX Stomp XL",
  "color": "#55db9c",
  "texto": "# 1. Flujo de señal\n\nMono → estéreo en el gabinete. El Noise Gate de la entrada no gasta ninguno de los 8 bloques y quita el zumbido antes de los drives y reverbs.\n\nEntrada: **Input Gate**\n\n1. LA Studio Comp (M)\n2. Teemah! (M)\n3. Compulsive Drive (M)\n4. Matchstick Ch1, amp (M)\n5. Dual Cab (S)\n6. Trinity Chorus (S)\n7. Dual Delay (S)\n8. Dynamic Hall (S)\n\nSalida: **Output L/R (estéreo)**\n\n(M) = mono · (S) = estéreo. Evita modelos pesados como Prize Drive o Tone Sovereign."
 }
]$aw$)
on conflict (clave) do nothing;

-- Integrantes del Equipo Azul: los del listado inicial más los que ya estén en la agenda.
insert into public.contenido (clave, valor)
select 'azul', jsonb_agg(nombre order by nombre)
from (
  select unnest(array['Bessy Zúniga','José Barahona','Josué Zúniga','Liz Villalobos','Mady Ortís','Noely Rosales','Rut Lagos']) as nombre
  union
  select trim(x) from public.agenda a, unnest(a.items) x where a.tipo = 'azul' and trim(x) <> ''
) n
on conflict (clave) do nothing;

-- Links de canciones nuevas, por mes y reunión
create table if not exists public.links (
  mes text not null check (mes ~ '^[0-9]{4}-[0-9]{2}$'),
  tipo text not null check (tipo in ('general', 'jovenes')),
  visible boolean not null default true,
  items jsonb not null default '[]',
  primary key (mes, tipo)
);
alter table public.links enable row level security;
grant select on public.links to anon, authenticated;
grant insert, update on public.links to authenticated;

drop policy if exists "ver links" on public.links;
drop policy if exists "editar links" on public.links;
create policy "ver links" on public.links for select to anon, authenticated using (visible);
create policy "editar links" on public.links for all to authenticated
  using (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'));
