#!/usr/bin/env python3
"""Crea en GitHub las incidencias y el tablero de Projects a partir de docs/backlog.md.

Requiere la CLI de GitHub con el permiso de Projects: gh auth login -s project
Uso: python3 scripts/crear_tablero.py [--simular]
Se puede ejecutar varias veces: no duplica incidencias ni proyectos.
"""
import json
import subprocess
import sys
from pathlib import Path

REPO = 'parrajuan612/agrimarket'
PROYECTO = 'AgriMarket'
COLUMNAS = [('Backlog', 'GRAY'), ('Sprint 3', 'BLUE'), ('En progreso', 'YELLOW'), ('En revisión', 'PURPLE'), ('Hecho', 'GREEN')]
ETIQUETAS = {'HU01': '1f6f43', 'HU02': '2b6cb0', 'HU03': 'b7791f', 'usabilidad': '805ad5', 'infra': '4a5568', 'docs': '718096'}


def leer_backlog():
    texto = (Path(__file__).resolve().parent.parent / 'docs' / 'backlog.md').read_text(encoding='utf-8')
    items = []
    for linea in texto.splitlines():
        celdas = [c.strip() for c in linea.strip().strip('|').split('|')]
        if len(celdas) == 5 and celdas[0][:2] in ('S1', 'S2', 'S3', 'B-'):
            ident, titulo, sprint, etiquetas, estado = celdas
            items.append({'titulo': f'{ident} · {titulo}', 'sprint': sprint, 'estado': estado,
                          'etiquetas': [e.strip() for e in etiquetas.split(',')]})
    return items


def gh(*args, entrada=None):
    r = subprocess.run(['gh', *args], input=entrada, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'Falló: gh {" ".join(args[:3])}\n{r.stderr.strip() or r.stdout.strip()}')
    return r.stdout


def api(metodo, ruta, cuerpo=None):
    args = ['api', '-X', metodo, ruta] + (['--input', '-'] if cuerpo else [])
    return json.loads(gh(*args, entrada=json.dumps(cuerpo) if cuerpo else None))


def graphql(consulta, **variables):
    cuerpo = json.dumps({'query': consulta, 'variables': variables})
    return json.loads(gh('api', 'graphql', '--input', '-', entrada=cuerpo))['data']


def main():
    items = leer_backlog()
    if '--simular' in sys.argv:
        for i in items:
            print(f"{i['estado']:12} {i['titulo']}  [{', '.join(i['etiquetas'])}]")
        print(f'{len(items)} ítems')
        return

    for nombre, color in ETIQUETAS.items():
        gh('label', 'create', nombre, '--repo', REPO, '--color', color, '--force')

    dueno, nombre_repo = REPO.split('/')
    datos = graphql('''query($dueno: String!, $nombre: String!) {
        repository(owner: $dueno, name: $nombre) { id }
        viewer { id projectsV2(first: 50) { nodes { id title url } } }
    }''', dueno=dueno, nombre=nombre_repo)

    proyecto = next((p for p in datos['viewer']['projectsV2']['nodes'] if p['title'] == PROYECTO), None)
    if not proyecto:
        proyecto = graphql('''mutation($dueno: ID!, $repo: ID!, $titulo: String!) {
            createProjectV2(input: {ownerId: $dueno, repositoryId: $repo, title: $titulo}) { projectV2 { id title url } }
        }''', dueno=datos['viewer']['id'], repo=datos['repository']['id'], titulo=PROYECTO)['createProjectV2']['projectV2']

    consulta_estado = '''query($id: ID!) { node(id: $id) { ... on ProjectV2 {
        field(name: "Status") { ... on ProjectV2SingleSelectField { id options { id name } } } } } }'''
    campo = graphql(consulta_estado, id=proyecto['id'])['node']['field']
    if [o['name'] for o in campo['options']] != [c for c, _ in COLUMNAS]:
        graphql('''mutation($campo: ID!, $opciones: [ProjectV2SingleSelectFieldOptionInput!]) {
            updateProjectV2Field(input: {fieldId: $campo, singleSelectOptions: $opciones}) { clientMutationId }
        }''', campo=campo['id'], opciones=[{'name': n, 'color': c, 'description': ''} for n, c in COLUMNAS])
        campo = graphql(consulta_estado, id=proyecto['id'])['node']['field']
    opcion = {o['name']: o['id'] for o in campo['options']}

    existentes = {i['title']: i for i in api('GET', f'repos/{REPO}/issues?state=all&per_page=100')}
    for item in items:
        incidencia = existentes.get(item['titulo']) or api('POST', f'repos/{REPO}/issues', {
            'title': item['titulo'], 'labels': item['etiquetas'],
            'body': f"Sprint: {item['sprint']}. Detalle en docs/backlog.md."})
        hecho = item['estado'] == 'Hecho'
        if hecho != (incidencia['state'] == 'closed'):
            api('PATCH', f"repos/{REPO}/issues/{incidencia['number']}", {'state': 'closed' if hecho else 'open'})
        fila = graphql('''mutation($proyecto: ID!, $contenido: ID!) {
            addProjectV2ItemById(input: {projectId: $proyecto, contentId: $contenido}) { item { id } }
        }''', proyecto=proyecto['id'], contenido=incidencia['node_id'])['addProjectV2ItemById']['item']['id']
        # Después de cerrar: GitHub mueve solo las incidencias cerradas y aquí se fija la columna definitiva.
        graphql('''mutation($proyecto: ID!, $fila: ID!, $campo: ID!, $opcion: String!) {
            updateProjectV2ItemFieldValue(input: {projectId: $proyecto, itemId: $fila, fieldId: $campo,
                value: {singleSelectOptionId: $opcion}}) { clientMutationId }
        }''', proyecto=proyecto['id'], fila=fila, campo=campo['id'], opcion=opcion[item['estado']])
        print(f"{item['estado']:12} {item['titulo']}")

    graphql('mutation($id: ID!) { updateProjectV2(input: {projectId: $id, public: true}) { clientMutationId } }',
            id=proyecto['id'])
    print(f"\nTablero público: {proyecto['url']}")


if __name__ == '__main__':
    main()
