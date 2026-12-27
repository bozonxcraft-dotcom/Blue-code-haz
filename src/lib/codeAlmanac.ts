/**
 * Almanaque de códigos (100% offline, sin APIs ni librerías externas).
 * 10 lenguajes y 30 ejemplos prácticos listos para copiar o probar en vivo (HTML/JS).
 */

export type AlmanacLanguageId =
  | 'HTML'
  | 'JavaScript'
  | 'Python'
  | 'C++'
  | 'Java'
  | 'C#'
  | 'PHP'
  | 'Go'
  | 'Rust'
  | 'SQL';

export type AlmanacLevel = 'Esencial' | 'Intermedio' | 'Patrón útil';

export interface AlmanacRecipe {
  id: string;
  title: string;
  level: AlmanacLevel;
  summary: string;
  code: string;
  tip: string;
}

export interface AlmanacLanguage {
  id: AlmanacLanguageId;
  shortTag: string;
  category: 'Web' | 'Propósito general' | 'Sistemas' | 'Datos';
  filename: string;
  runHint: string;
  runnable: boolean;
  overview: string;
  recipes: ReadonlyArray<AlmanacRecipe>;
}

const LEVELS: readonly AlmanacLevel[] = ['Esencial', 'Intermedio', 'Patrón útil'];
const CATS: readonly AlmanacLanguage['category'][] = ['Web', 'Propósito general', 'Sistemas', 'Datos'];

type RawRecipe = readonly [string, number, string, string, string];
type RawLang = readonly [AlmanacLanguageId, string, number, string, string, boolean, string, readonly RawRecipe[]];

const RAW: readonly RawLang[] = [
  ['HTML', 'HTML5', 0, 'index.html', 'Ábrelo en el navegador.', true, 'Estructura semántica web: botones, tarjetas y formularios.', [
    ['Botón interactivo', 0, 'Clic cambia el texto.', `<h1>Hola</h1>\n<button onclick="this.textContent='¡Funciona!'">Pulsa</button>`, 'Prefiere textContent sobre innerHTML.'],
    ['Tarjeta semántica', 1, 'Bloque accesible con article/header.', `<article style="padding:12px;border:1px solid #cbd5e1;border-radius:10px">\n  <header><small>GUÍA</small><h2>HTML5</h2></header>\n  <p>Contenido claro.</p>\n</article>`, 'Usa un solo <h1> por vista.'],
    ['Formulario nativo', 2, 'Validación de correo sin JS extra.', `<form onsubmit="event.preventDefault();m.textContent='Listo'">\n  <input type="email" required placeholder="tu@correo.com">\n  <button type="submit">OK</button><p id="m"></p>\n</form>`, 'Revalida siempre en servidor.'],
  ]],
  ['JavaScript', 'JS', 0, 'app.js', 'Navegador o: node app.js', true, 'Lógica para navegador y Node.js.', [
    ['Promedio con reduce', 0, 'Suma y promedia sin mutar.', `const notas=[4,5,3];\nconst total=notas.reduce((a,b)=>a+b,0);\nconsole.log("Promedio:",(total/notas.length).toFixed(2));`, 'Valida length > 0 antes de dividir.'],
    ['Filtrar y mapear', 1, 'Encadena filter y map.', `const t=[{n:"Backup",ok:true},{n:"Test",ok:false}];\nconsole.log(t.filter(x=>!x.ok).map(x=>x.n));`, 'Devuelven arreglos nuevos.'],
    ['JSON seguro', 2, 'Evita caídas por JSON inválido.', `const leer=(s,fb)=>{try{return JSON.parse(s)}catch{return fb}};\nconsole.log(leer('{"ok":true}',{}),leer('mal',{err:true}));`, 'Valida tipos tras parsear.'],
  ]],
  ['Python', 'Py 3', 1, 'app.py', 'python3 app.py', false, 'Scripts, datos y aprendizaje.', [
    ['Entrada y f-string', 0, 'Saludo limpio por consola.', `nombre=input("Tu nombre: ").strip()\nprint(f"Hola, {nombre or 'visitante'}")`, '.strip() quita espacios extra.'],
    ['List comprehension', 1, 'Filtra y promedia en línea.', `n=[12,7,19,4,22]\nm=[x for x in n if x>=10]\nprint(m,round(sum(m)/len(m),2))`, 'Usa for si se alarga.'],
    ['Leer UTF-8', 2, 'Lectura segura con pathlib.', `from pathlib import Path\nr=Path("notas.txt")\nif r.exists(): print(len(r.read_text(encoding="utf-8").splitlines()))`, 'Declara encoding="utf-8".'],
  ]],
  ['C++', 'C++17', 2, 'app.cpp', 'g++ app.cpp -o app && ./app', false, 'Alto rendimiento y control de memoria.', [
    ['Bucle iostream', 0, 'Imprime del 1 al 5.', `#include <iostream>\nint main(){for(int i=1;i<=5;i++)std::cout<<i<<"\\n";}`, 'Usa "\\n" en bucles.'],
    ['Vector dinámico', 1, 'Memoria gestionada automática.', `#include <iostream>\n#include <vector>\nint main(){std::vector<int>d{10,20,30};int s=0;for(int v:d)s+=v;std::cout<<s<<"\\n";}`, 'Compila con -Wall -Wextra.'],
    ['Struct const&', 2, 'Evita copias al leer.', `struct P{double x,y;};\nvoid ver(const P&p){std::cout<<p.x<<","<<p.y<<"\\n";}`, 'const& evita mutaciones.'],
  ]],
  ['Java', 'Java 21', 1, 'Main.java', 'java Main.java', false, 'Multiplataforma para servidor y Android.', [
    ['Clase principal', 0, 'Archivo único ejecutable.', `public class Main{public static void main(String[]a){System.out.println("Hola");}}`, 'El archivo coincide con la clase.'],
    ['Record inmutable', 1, 'Datos sin código repetitivo.', `record Tarea(String t,boolean ok){}\nvar x=new Tarea("Estudiar",false);\nSystem.out.println(x.t());`, 'Ideal para datos inmutables.'],
    ['Streams', 2, 'Filtro declarativo.', `var p=List.of(3,8,12,5).stream().filter(n->n%2==0).toList();\nSystem.out.println(p);`, '.toList() es inmutable.'],
  ]],
  ['C#', '.NET', 1, 'Program.cs', 'dotnet run', false, 'Escritorio, APIs y juegos .NET.', [
    ['Nivel superior', 0, 'Programa mínimo limpio.', `using System;\nConsole.WriteLine("Hola");`, 'Divide apps grandes en clases.'],
    ['Consulta LINQ', 1, 'Filtra y ordena listas.', `int[]v={14,5,22,9};\nConsole.WriteLine(string.Join(",",v.Where(x=>x>=10).OrderBy(x=>x)));`, 'Usa .ToList() si reutilizas.'],
    ['Switch moderno', 2, 'Evalúa rangos con respaldo.', `string d(int t)=>t switch{<10=>"Frío",<=25=>"Bien",_=>"Calor"};\nConsole.WriteLine(d(21));`, '_ cubre el resto de casos.'],
  ]],
  ['PHP', 'PHP 8', 0, 'app.php', 'php app.php', false, 'Backend web clásico y vigente.', [
    ['Foreach', 0, 'Recorre arreglos.', `<?php\nforeach(["manzana","pera"] as $f) echo $f.PHP_EOL;`, 'PHP_EOL respeta el SO.'],
    ['Match estricto', 1, 'Compara tipo y valor.', `<?php\necho match(200){200=>"OK",404=>"No",default=>"Otro"};`, 'No requiere break.'],
    ['Escape XSS', 2, 'Salida HTML segura.', `<?php\necho htmlspecialchars("<script>",ENT_QUOTES,"UTF-8");`, 'Escapa siempre datos externos.'],
  ]],
  ['Go', 'Go', 2, 'app.go', 'go run app.go', false, 'Rápido y simple para redes y CLIs.', [
    ['Mínimo', 0, 'package main y fmt.', `package main\nimport "fmt"\nfunc main(){fmt.Println("Hola")}`, 'Formatea con gofmt -w .'],
    ['Error explícito', 1, 'Error como valor.', `func div(a,b float64)(float64,error){\n  if b==0{return 0,errors.New("cero")}\n  return a/b,nil\n}`, 'Evalúa err!=nil primero.'],
    ['Conteo mapa', 2, 'Frecuencias con map.', `c:=map[string]int{}\nfor _,p:=range[]string{"go","web","go"}{c[p]++}\nfmt.Println(c)`, 'El valor cero de int es 0.'],
  ]],
  ['Rust', 'Rust', 2, 'app.rs', 'rustc app.rs && ./app', false, 'Velocidad y memoria segura.', [
    ['println!', 0, 'Macro verificada al compilar.', `fn main(){println!("Hola");}`, 'Usa cargo new/run en proyectos.'],
    ['Option y match', 1, 'Evita valores nulos.', `match ["a","b"].get(1){Some(v)=>println!("{}",v),None=>println!("vacío")}`, 'Cubre Some y None.'],
    ['Iteradores', 2, 'Suma filtrada veloz.', `let s:i32=[1,2,3,4,6].iter().filter(|n|**n%2==0).sum();\nprintln!("{}",s);`, 'Inmutable por defecto.'],
  ]],
  ['SQL', 'SQLite', 3, 'datos.sql', 'sqlite3 datos.db', false, 'Tablas, filtros y consultas.', [
    ['CRUD básico', 0, 'Crear, insertar y leer.', `CREATE TABLE tareas(id INTEGER PRIMARY KEY,titulo TEXT);\nINSERT INTO tareas(titulo)VALUES('Estudiar');\nSELECT * FROM tareas;`, 'Usa ? para evitar inyección SQL.'],
    ['GROUP BY', 1, 'Resume por estado.', `SELECT hecha,COUNT(*)AS total FROM tareas GROUP BY hecha;`, 'Alias claros con AS.'],
    ['Índice', 2, 'Acelera consultas.', `CREATE INDEX IF NOT EXISTS idx_h ON tareas(hecha);\nSELECT * FROM tareas WHERE hecha=0 LIMIT 20;`, 'Usa LIMIT en tablas grandes.'],
  ]],
];

export const ALMANAC_LANGUAGES: ReadonlyArray<AlmanacLanguage> = RAW.map(
  ([id, shortTag, catIdx, filename, runHint, runnable, overview, rawRecipes]) => ({
    id,
    shortTag,
    category: CATS[catIdx],
    filename,
    runHint,
    runnable,
    overview,
    recipes: rawRecipes.map(([title, lvlIdx, summary, code, tip], idx) => ({
      id: `${id.toLowerCase().replace(/\W/g, '')}-${idx}`,
      title,
      level: LEVELS[lvlIdx],
      summary,
      code,
      tip,
    })),
  }),
);
