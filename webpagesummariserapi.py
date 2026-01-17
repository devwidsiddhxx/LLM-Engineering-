import requests
from bs4 import BeautifulSoup
import json
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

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

def summarize_with_groq(content, url, model="llama-3.3-70b-versatile"):
    """
    Summarize content using Groq API
    Available models:
    - llama-3.3-70b-versatile (recommended - best quality)
    - llama-3.1-8b-instant (faster, good quality)
    - mixtral-8x7b-32768 (alternative option)
    """
    try:
        print(f"🤖 Generating summary with Groq ({model})...")
        
        # Check if API key is set
        if not GROQ_API_KEY:
            print("❌ Error: GROQ_API_KEY not found in environment variables!")
            print("   Please create a .env file with your API key.")
            print("   Example: GROQ_API_KEY=your-api-key-here")
            return None
        
        # Limit content length
        max_length = 8000
        if len(content) > max_length:
            content = content[:max_length] + "..."
            print(f"⚠️  Content truncated to {max_length} characters")
        
        # Create messages for chat completion
        messages = [
            {
                "role": "system",
                "content": "You are a helpful assistant that creates clear and concise summaries of webpage content. Focus on the main points and key information."
            },
            {
                "role": "user",
                "content": f"Please summarize the following webpage content from {url}:\n\n{content}"
            }
        ]
        
        # Request payload
        payload = {
            "model": model,
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 500,
            "top_p": 1,
            "stream": False
        }
        
        # Headers with API key
        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        
        # Make request to Groq API
        response = requests.post(GROQ_API_URL, json=payload, headers=headers, timeout=30)
        response.raise_for_status()
        
        # Extract summary from response
        result = response.json()
        summary = result['choices'][0]['message']['content']
        
        print("✅ Summary generated successfully!")
        return summary
        
    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 401:
            print("❌ Error: Invalid API key!")
            print("   Please check your Groq API key.")
        elif e.response.status_code == 429:
            print("❌ Error: Rate limit exceeded!")
            print("   Please wait a moment and try again.")
        else:
            print(f"❌ HTTP Error: {e}")
        return None
    except requests.exceptions.RequestException as e:
        print(f"❌ Error calling Groq API: {e}")
        return None

def main():
    """
    Main function to run the webpage summarizer
    """
    print("=" * 60)
    print("🌐 WEBPAGE SUMMARIZER WITH GROQ API")
    print("=" * 60)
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
    summary = summarize_with_groq(content, url)
    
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
