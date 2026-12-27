# check_blocks.py  ->  python check_blocks.py carpeta_con_los_bloques
import glob
import os
import re
import sys

REQUIRED_HEADINGS = [
    "## A. CÓMO LEER",
    "## 1. BRIEFING",
    "## 2. PROTOCOLO",
    "## 3. DECISIÓN",
    "## 4. ARQUITECTURA",
    "## 5. SEGURIDAD",
    "## 6. DATOS",
    "## 7. DISEÑO",
    "## 8. INTERFAZ",
    "## 9. ACCESIBILIDAD",
    "## 10. SEO",
    "## 11. PRUEBAS",
    "## 12. VISTA PREVIA",
    "## 13. DESPLIEGUE",
    "## 14. CALIDAD",
    "## 15. EXTRAS",
    "## 16. DEFINICIÓN",
    "## 17. ANTI-PATRONES",
    "## 18. FUENTES",
    "## 19. LEGAL COLOMBIA",
    "## 20. CONTROL DE INTEGRIDAD",
    "## ANEXO A."
]
MIN_RULES = 514
PREFIXES = ("LEGCO|LEG|SEC|AUD|WH|SQL|DEP|PERF|TP|CA|AC|SEO|DT|SRV|DP|OP|LNK|EST|ING|INT|"
            "MIG|MD|SL|MODE|AP|DOD|CK|ANX|PLT|CO|ST|AR|AN|RS|IGR|B-")

problems = []
parts = []
for n in range(1, 6):
    found = sorted(glob.glob(os.path.join(sys.argv[1], "0%d_*.md" % n)))
    if not found:
        problems.append("falta el archivo del bloque %d" % n)
        continue
    with open(found[0], encoding="utf-8") as f:
        part = f.read()
    if ("BLOQUE %d/5" % n) not in part.split("\n", 1)[0]:
        problems.append("el bloque %d no tiene su encabezado" % n)
    if ("=== FIN DEL BLOQUE %d/5" % n) not in part:
        problems.append("el bloque %d no tiene su marcador final (cortado)" % n)
    parts.append(part)
text = "\n".join(parts)

# 1. Encabezados y marcador final (detecta documentos cortados)
for heading in REQUIRED_HEADINGS:
    if ("\n" + heading) not in ("\n" + text):
        problems.append("falta el encabezado: " + heading)
end = re.search(r"=== FIN DE LA GUÍA v([\d.]+) ===\s*$", text)
if not end:
    problems.append("no termina con el marcador final (documento truncado)")

# 2. Reglas definidas y referencias rotas
defined = set(re.findall(r"^\s*- \[([A-Za-z]+-?\d+[a-z]?)\]", text, re.M))
defined |= set(re.findall(r"^#### (PLT\d)\.", text, re.M))
if len(defined) < MIN_RULES:
    problems.append("solo %d reglas con identificador (se esperaban al menos %d)" % (len(defined), MIN_RULES))
used = set(re.findall(r"\b((?:" + PREFIXES + r")\d+[a-z]?)\b", text))
broken = sorted(i for i in used if i not in defined)
if broken:
    problems.append("referencias a reglas que no existen: " + ", ".join(broken))

# 3. La versión debe ser la misma en todos los lugares
patterns = {
    "cabecera": r"PROFESIONAL \(v([\d.]+)",
    "YAML de §16.3": r"^version: ([\d.]+)",
    "prompt del Anexo A": r"Profesional v([\d.]+), que será",
}
versions = {}
for name, pattern in patterns.items():
    m = re.search(pattern, text, re.M)
    if m:
        versions[name] = m.group(1)
    else:
        problems.append("no se encontró la versión en: " + name)
if end:
    versions["marcador final"] = end.group(1)
if len(set(versions.values())) > 1:
    problems.append("versiones distintas: " + str(versions))

# 4. Los id legales deben coincidir entre §16.2, §16.3 y §19.8
def block(start, stop):
    a, b = text.find(start), text.find(stop)
    return text[a:b] if a != -1 and b != -1 else ""

yaml_ids = set(re.findall(r"id: (legal_co_[a-z_]+)", text))
table_ids = set(re.findall(r"^\| `(legal_co_[a-z_]+)`", block("### 19.8", "### 19.9"), re.M))
list_ids = set(re.findall(r"`(legal_co_[a-z_]+)`", block("### 16.2", "### 16.3")))
if not (yaml_ids and yaml_ids == table_ids == list_ids):
    problems.append("los id legal_co_* no coinciden entre §16.2, §16.3 y §19.8")

# 5. Renombrados completos (plantillas legales PLT1-PLT4)
if re.search(r"#### T[1-4]\.|[Pp]lantilla T[1-4]\b", text):
    problems.append("quedan plantillas con el nombre antiguo T1-T4 (deben ser PLT1-PLT4)")

if problems:
    print("Documento INCOMPLETO o INCOHERENTE:")
    for p in problems:
        print(" -", p)
    sys.exit(1)
print("Documento completo y coherente: %d reglas, %d encabezados, versión %s." %
      (len(defined), len(REQUIRED_HEADINGS), end.group(1)))
