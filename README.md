# chrome-bookmarks-mcp

Serveur MCP pour retrouver et nettoyer les favoris de Chrome en langage naturel.

```
Client MCP (Claude Desktop, Claude Code…) ⇄ stdio ⇄ server.py ⇄ WebSocket 127.0.0.1 ⇄ extension ⇄ chrome.bookmarks
```

Tout passe par l'API officielle de Chrome : le navigateur reste ouvert, et si la
synchronisation Google est active, les changements se propagent à tes autres machines.

## 1. Installer l'extension (dans chaque Chrome)

1. Ouvre `chrome://extensions` et active le **Mode développeur**.
2. Clique sur **Charger l'extension non empaquetée** et choisis le dossier `extension/`.
3. L'icône affiche le badge **ON** dès qu'un serveur MCP tourne. Un clic sur l'icône force la reconnexion.

## 2. Brancher le serveur (sur chaque machine)

Le plus simple est [uv](https://docs.astral.sh/uv/), qui installe les dépendances tout seul :

```bash
uv run /chemin/vers/chrome-bookmarks-mcp/server.py
```

Sans uv : `pip install mcp websockets httpx`, puis `python server.py`.

**Claude Code**

```bash
claude mcp add chrome-bookmarks -- uv run /chemin/vers/chrome-bookmarks-mcp/server.py
```

**Claude Desktop et les autres clients MCP** (fichier de configuration JSON)

```json
{
  "mcpServers": {
    "chrome-bookmarks": {
      "command": "uv",
      "args": ["run", "C:\\Users\\toi\\chrome-bookmarks-mcp\\server.py"]
    }
  }
}
```

Sous Linux, remplace le chemin par `/home/toi/chrome-bookmarks-mcp/server.py`.

## 3. Utiliser

- « Retrouve le favori sur le test EDL du Poco F5. »
- « Montre-moi mes doublons et propose lesquels supprimer. »
- « Classe les favoris en vrac de la barre de favoris dans des dossiers par thème. »
- « Vérifie les liens morts du dossier Dev. »

## Outils

| Lecture | Écriture |
| --- | --- |
| `bookmarks_status` | `create_folder` |
| `search_bookmarks` | `add_bookmark` |
| `get_folder_tree` | `move_bookmarks` |
| `list_bookmarks` | `update_bookmark` |
| `find_duplicates` | `delete_bookmarks` |
| `check_links` | `backup_bookmarks` |

## Sécurités

- **Sauvegarde automatique** avant la première modification de chaque session, dans
  `~/.chrome-bookmarks-mcp/backups/` (HTML réimportable : `chrome://bookmarks` > ⋮ > Importer).
  Dossier modifiable avec la variable `BOOKMARKS_MCP_BACKUP_DIR`.
- Un dossier non vide n'est supprimé que sur demande explicite, et les dossiers racine de
  Chrome ne sont jamais modifiés.
- Le WebSocket n'écoute que sur `127.0.0.1` et refuse toute origine autre qu'une extension
  Chrome. Pour n'accepter que la tienne, mets son ID (visible dans `chrome://extensions`)
  dans la variable `BOOKMARKS_MCP_EXTENSION_ID`.

## Dépannage

- **« L'extension n'est pas connectée »** : Chrome doit être ouvert et l'extension activée.
  Elle retente la connexion toutes les 30 secondes ; un clic sur son icône le fait tout de suite.
- **Plusieurs clients en même temps** : chaque serveur prend un port libre entre 8765 et 8769,
  et l'extension se connecte à tous.
- **`check_links`** : les sites qui bloquent les robots sortent en « uncertain », pas en « dead ».

## Tests

```bash
uv run --no-project --with pytest --with mcp --with websockets --with httpx python -m pytest -q tests
```

## Licence

[MIT](LICENSE)
