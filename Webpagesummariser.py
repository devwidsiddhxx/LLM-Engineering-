import requests
from bs4 import BeautifulSoup
import json

def fetch_webpage_content(url):
    """
    Fetch and extract text content from a webpage
    """
    try:
        print(f"📥 Fetching content from: {url}")
        
        # Add headers to avoid being blocked
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse HTML
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Remove script and style elements
        for element in soup(['script', 'style', 'nav', 'footer', 'aside']):
            element.decompose()
        
        # Get text content
        text = soup.get_text(separator=' ', strip=True)
        
        # Clean up whitespace
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = ' '.join(chunk for chunk in chunks if chunk)
        
        print(f"✅ Successfully fetched {len(text)} characters")
        return text
        
    except requests.exceptions.RequestException as e:
        print(f"❌ Error fetching webpage: {e}")
        return None

def summarize_with_ollama(content, url, model="gemma3:270m"):
    """
    Summarize content using local Ollama instance
    """
    try:
        print(f"🤖 Generating summary with {model}...")
        
        # Limit content length to avoid overwhelming the model
        max_length = 6000
        if len(content) > max_length:
            content = content[:max_length] + "..."
            print(f"⚠️  Content truncated to {max_length} characters")
        
        # Create prompt
        prompt = f"""Please provide a clear and concise summary of the following webpage content.

URL: {url}

Content:
{content}

Summary (focus on the main points and key information):"""
        
        # Ollama API endpoint
        ollama_url = "http://localhost:11434/api/generate"
        
        # Request payload
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.7,
                "num_predict": 500
            }
        }
        
        # Make request to Ollama
        response = requests.post(ollama_url, json=payload, timeout=60)
        response.raise_for_status()
        
        # Extract summary from response
        result = response.json()
        summary = result.get('response', '')
        
        print("✅ Summary generated successfully!")
        return summary
        
    except requests.exceptions.ConnectionError:
        print("❌ Error: Cannot connect to Ollama. Make sure Ollama is running!")
        print("   Start Ollama and try again.")
        return None
    except requests.exceptions.RequestException as e:
        print(f"❌ Error calling Ollama API: {e}")
        return None

def check_ollama_status():
    """
    Check if Ollama is running and accessible
    """
    try:
        response = requests.get("http://localhost:11434/api/tags", timeout=5)
        if response.status_code == 200:
            models = response.json().get('models', [])
            print("✅ Ollama is running!")
            print(f"📦 Available models: {', '.join([m['name'] for m in models])}")
            return True
        return False
    except:
        print("❌ Ollama is not running or not accessible at http://localhost:11434")
        print("   Please start Ollama first!")
        return False

def main():
    """
    Main function to run the webpage summarizer
    """
    print("=" * 60)
    print("🌐 WEBPAGE SUMMARIZER WITH OLLAMA")
    print("=" * 60)
    print()
    
    # Check if Ollama is running
    if not check_ollama_status():
        return
    
    print()
    
    # Get URL from user
    url = input("Enter the webpage URL to summarize: ").strip()
    
    if not url:
        print("❌ No URL provided!")
        return
    
    # Add https:// if not present
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url
    
    print()
    
    # Fetch webpage content
    content = fetch_webpage_content(url)
    
    if not content:
        return
    
    print()
    
    # Generate summary
    summary = summarize_with_ollama(content, url)
    
    if summary:
        print()
        print("=" * 60)
        print("📝 SUMMARY")
        print("=" * 60)
        print()
        print(summary)
        print()
        print("=" * 60)

if __name__ == "__main__":
    main()
