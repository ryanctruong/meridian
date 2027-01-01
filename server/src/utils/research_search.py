import ipaddress
import json
from urllib.parse import urlsplit, urlunsplit

import httpx

import config
from src.utils.research_errors import ResearchExecutionError

def public_url(value):
    """Validate a citation link; the application never fetches this URL itself."""
    if not isinstance(value, str) or len(value) > 2048 or any(ord(char) < 32 for char in value):
        return None
    try:
        parsed = urlsplit(value)
        host = (parsed.hostname or '').lower()
        if parsed.scheme != 'https' or parsed.username or parsed.password or parsed.port not in (None, 443):
            return None
        if not host or '.' not in host or host.endswith(('.local', '.internal', '.localhost')) or '%' in host:
            return None
        try:
            if not ipaddress.ip_address(host).is_global:
                return None
        except ValueError:
            pass
        return urlunsplit(('https', parsed.netloc, parsed.path or '/', parsed.query, ''))
    except (ValueError, TypeError):
        return None

def search_external(question, subquestion):
    if not config.TAVILY_API_KEY:
        raise ResearchExecutionError('External search is not configured. Add TAVILY_API_KEY to server/.env and restart the API and research worker.')
    # Only the explicitly reviewed question/subquestion goes to search. No filenames,
    # retrieved workspace passages, report drafts, or previous search results.
    query = f'{question[:700]} {subquestion[:500]}'[:1200]
    try:
        with httpx.Client(timeout=httpx.Timeout(45, connect=10), follow_redirects=False) as client:
            with client.stream('POST', 'https://api.tavily.com/search',
                headers={'Authorization': f'Bearer {config.TAVILY_API_KEY}'},
                json={'query': query, 'search_depth': 'basic', 'topic': 'general', 'max_results': 3,
                      'include_raw_content': 'text', 'include_answer': False, 'include_images': False,
                      'auto_parameters': False}) as response:
                if response.status_code in (401, 403):
                    raise ResearchExecutionError('Tavily rejected the search key. Check the key and provider permissions before retrying.')
                if response.status_code in (429, 432, 433):
                    raise ResearchExecutionError('Tavily search limits or credits were reached. Check your provider account before retrying.')
                response.raise_for_status()
                data = bytearray()
                for piece in response.iter_bytes():
                    data.extend(piece)
                    if len(data) > 2 * 1024 * 1024:
                        raise ResearchExecutionError('The search response was too large. Try a more focused research question.')
                payload = json.loads(data)
    except ResearchExecutionError:
        raise
    except Exception:
        raise ResearchExecutionError('External search is temporarily unavailable. Please try again later.') from None
    sources = []
    for item in payload.get('results', [])[:3]:
        url = public_url(item.get('url'))
        raw = item.get('raw_content')
        content = raw if isinstance(raw, str) and raw.strip() else item.get('content', '')
        if not url or not isinstance(content, str) or not content.strip():
            continue
        sources.append({'kind': 'external', 'title': str(item.get('title') or url).replace('\x00', '')[:255], 'url': url,
                        'excerpt': content.replace('\x00', '').strip()[:4000],
                        'evidence_type': 'page_text' if content is raw else 'search_excerpt'})
    return sources
