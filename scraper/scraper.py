import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import os
import json

current_dir = os.path.dirname(os.path.abspath(__file__))
config_file = os.path.join(current_dir, "scraper_config.json")
state_file = os.path.join(current_dir, "scraper_state.json")

target_records = 500
delay = 2.0
timeout_val = 10
retries_val = 3
custom_user_agent = "Chrome 138"
rotate_user_agents = True
use_proxy = False
proxy_url = ""

if os.path.exists(config_file):
    try:
        with open(config_file, "r") as f:
            cfg = json.load(f)
            target_records = cfg.get("targetRecords", target_records)
            delay = cfg.get("delay", delay)
            timeout_val = cfg.get("timeout", timeout_val)
            retries_val = cfg.get("retries", retries_val)
            custom_user_agent = cfg.get("userAgent", custom_user_agent)
            rotate_user_agents = cfg.get("rotateUserAgents", rotate_user_agents)
            use_proxy = cfg.get("useProxy", use_proxy)
            proxy_url = cfg.get("proxyUrl", proxy_url)
    except:
        pass

state = {"total_scraped": 0, "last_page": 0, "targetRecords": target_records}
if os.path.exists(state_file):
    try:
        with open(state_file, "r") as f:
            saved_state = json.load(f)
            state["total_scraped"] = saved_state.get("total_scraped", 0)
            state["last_page"] = saved_state.get("last_page", 0)
            state["targetRecords"] = target_records
    except:
        pass

command_file = os.path.join(current_dir, "scraper_command.json")

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36"
}

print(f"Starting scraper. Target: {target_records}, Currently Scraped: {state['total_scraped']}, Resuming from page: {state['last_page'] + 1}")

page = state["last_page"] + 1

while state["total_scraped"] < target_records:
    # Check commands
    if os.path.exists(command_file):
        try:
            with open(command_file, "r") as f:
                cmd = json.load(f).get("command", "run")
            if cmd == "stop":
                print("Received STOP command. Exiting.")
                break
            while cmd == "pause":
                print("Paused. Waiting for resume...")
                time.sleep(3)
                with open(command_file, "r") as f2:
                    cmd = json.load(f2).get("command", "run")
                if cmd == "stop":
                    break
            if cmd == "stop":
                print("Received STOP command while paused. Exiting.")
                break
        except Exception:
            pass

    time.sleep(delay)
    print(f"\nPage: {page}")
    page_cars = []

    url = f"https://eg.hatla2ee.com/ar/car/search?page={page}"

    req_headers = headers.copy()
    if rotate_user_agents:
        import random
        agents = [
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
            "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Mobile/15E148 Safari/604.1",
            "Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0"
        ]
        req_headers["User-Agent"] = random.choice(agents)
    elif custom_user_agent:
        req_headers["User-Agent"] = custom_user_agent
        
    req_proxies = None
    if use_proxy and proxy_url:
        req_proxies = {"http": proxy_url, "https": proxy_url}

    try:
        response = None
        for attempt in range(retries_val):
            try:
                response = requests.get(
                    url,
                    headers=req_headers,
                    proxies=req_proxies,
                    timeout=timeout_val
                )
                break
            except Exception as req_e:
                print(f"Request attempt {attempt + 1} failed: {req_e}")
                time.sleep(2)
        
        if response is None:
            raise Exception("All retry attempts failed")

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        cards = soup.select(
            'div[data-slot="card"]'
        )

        print("Cards found:", len(cards))

        for card in cards:

            try:

                # Extract URL to filter out showrooms
                link = ""
                href = card.select_one('a')
                if href:
                    href_val = href.get("href")
                    if isinstance(href_val, list):
                        href_val = href_val[0]
                    if href_val:
                        link = "https://eg.hatla2ee.com" + href_val
                        if '/showroom/' in href_val:
                            continue

                # Maps for translation
                trans_map = {
                    "توماتيك": "Automatic",
                    "مانيوال": "Manual",
                    "عادي": "Manual"
                }
                fuel_map = {
                    "بنزين": "Gasoline",
                    "غاز": "Natural Gas",
                    "ديزل": "Diesel",
                    "كهرب": "Electric",
                    "هجين": "Hybrid"
                }

                # Extract Brand, Model (Location is ignored)
                tags = card.select('.flex.flex-wrap.gap-1\\.5.items-start > *')
                brand = ""
                model = ""
                if len(tags) >= 2:
                    brand_href = tags[1].get('href') if tags[1].name == 'a' else None
                    if isinstance(brand_href, list):
                        brand_href = brand_href[0]
                    if brand_href:
                        brand = brand_href.strip('/').split('/')[-1].replace('-', ' ').title()
                    else:
                        brand = tags[1].text.strip()
                if len(tags) >= 3:
                    model_href = tags[2].get('href') if tags[2].name == 'a' else None
                    if isinstance(model_href, list):
                        model_href = model_href[0]
                    if model_href:
                        model = model_href.strip('/').split('/')[-1].replace('-', ' ').title()
                    else:
                        model = tags[2].text.strip()

                # Extract Year, Kilometers, Transmission, Fuel Type
                spans = [s.text.strip() for s in card.select('.text-xs span') if s.text.strip()]
                year = ""
                km = ""
                trans = ""
                fuel = ""
                if len(spans) >= 1: year = spans[0]
                if len(spans) >= 2: km = spans[1].replace('كم', '').replace('کم', '').strip()
                if len(spans) >= 3:
                    trans = spans[2]
                    for k, v in trans_map.items():
                        if k in trans:
                            trans = v
                            break
                if len(spans) >= 4:
                    fuel = spans[3]
                    for k, v in fuel_map.items():
                        if k in fuel:
                            fuel = v
                            break

                # Extract Price
                price = ""
                p = card.select_one('.text-primary')
                if p:
                    price = p.text.strip()

                # Extract Images
                images = []
                for img in card.select('img'):
                    src = img.get('src')
                    if src and 'agency_logo' not in src and 'avatar' not in src:
                        images.append(src)
                
                images = images[:4]
                while len(images) < 4:
                    images.append("")

                page_cars.append({
                    "Brand": brand,
                    "Model": model,
                    "Year": year,
                    "Kilometers": km,
                    "Transmission": trans,
                    "Fuel Type": fuel,
                    "Price": price,
                    "Image1": images[0],
                    "Image2": images[1],
                    "Image3": images[2],
                    "Image4": images[3],
                    "URL": link
                })

            except Exception as e:

                print(
                    "Card Error:",
                    e
                )

    except Exception as e:
        print("Page Error:", e)

    if page_cars:
        needed = target_records - state["total_scraped"]
        if len(page_cars) > needed:
            page_cars = page_cars[:needed]
            
        # Send to ingest API
        try:
            res = requests.post("http://localhost:8000/api/admin/scraper/ingest", json={"new_cars": page_cars})
            if res.status_code == 200:
                print(f"Ingested {len(page_cars)} cars.")
                state["total_scraped"] += len(page_cars)
            else:
                print(f"Ingest failed: {res.text}")
        except Exception as e:
            print(f"Ingest API Error: {e}")
            
    state["last_page"] = page
    with open(state_file, "w") as f:
        json.dump(state, f)
        
    if not page_cars and page > 1000:
        break
        
    page += 1

print("\nScraping session finished. Total scraped:", state["total_scraped"])