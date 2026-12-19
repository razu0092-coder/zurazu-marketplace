import json, random, re, os
random.seed(2026)
CATS=[('T-Shirt','টি-শার্ট'),('Hoodie','হুডি'),('Shirt','শার্ট'),('Pant','প্যান্ট'),('Cap','ক্যাপ'),('Perfume','পারফিউম'),('Watch','ঘড়ি'),('Shoes','জুতা'),('Bag','ব্যাগ'),('Sunglasses','সানগ্লাস')]
CL=['Black','White','Navy','Olive','Grey','Maroon']
B={ 'T-Shirt':dict(sz=['S','M','L','XL'],cl=CL[:4],items=[('Classic Cotton Crew Neck T-Shirt','ক্লাসিক কটন ক্রু নেক টি-শার্ট',499,699),('Oversized Drop Shoulder Tee','ওভারসাইজড ড্রপ শোল্ডার টি-শার্ট',599,799),('Premium Pique Polo T-Shirt','প্রিমিয়াম পিকে পোলো টি-শার্ট',699,999),('Graphic Print Street Tee','গ্রাফিক প্রিন্ট স্ট্রিট টি-শার্ট',549,749)]),
 'Hoodie':dict(sz=['S','M','L','XL','XXL'],cl=CL[:5],items=[('Fleece Pullover Hoodie','ফ্লিস পুলওভার হুডি',1199,1599),('Zip-Up Cotton Hoodie','জিপ-আপ কটন হুডি',1299,1699),('Oversized Winter Hoodie','ওভারসাইজড উইন্টার হুডি',1399,1899),('Minimal Logo Hoodie','মিনিমাল লোগো হুডি',999,1399)]),
 'Shirt':dict(sz=['S','M','L','XL'],cl=['White','Sky Blue','Black','Navy'],items=[('Slim Fit Formal Shirt','স্লিম ফিট ফরমাল শার্ট',899,1199),('Casual Checked Shirt','ক্যাজুয়াল চেক শার্ট',799,1099),('Linen Blend Summer Shirt','লিনেন ব্লেন্ড সামার শার্ট',999,1399),('Oxford Button-Down Shirt','অক্সফোর্ড বাটন-ডাউন শার্ট',949,1299)]),
 'Pant':dict(sz=['30','32','34','36'],cl=['Black','Khaki','Navy','Grey'],items=[('Stretch Slim Fit Chinos','স্ট্রেচ স্লিম ফিট চিনোস',999,1399),('Cotton Cargo Pant','কটন কার্গো প্যান্ট',1099,1499),('Classic Denim Jeans','ক্লাসিক ডেনিম জিন্স',1299,1799),('Jogger Pant','জগার প্যান্ট',699,999)]),
 'Cap':dict(sz=[],cl=['Black','White','Navy','Olive'],items=[('Classic Baseball Cap','ক্লাসিক বেসবল ক্যাপ',399,549),('Snapback Street Cap','স্ন্যাপব্যাক স্ট্রিট ক্যাপ',449,599),('Bucket Hat','বাকেট হ্যাট',499,699)]),
 'Perfume':dict(sz=[],cl=[],items=[('Oud Noir Eau de Parfum 100ml','ঊদ নোয়ার ইউ ডি পারফিউম ১০০মিলি',1499,1999),('Fresh Aqua Body Spray 150ml','ফ্রেশ অ্যাকোয়া বডি স্প্রে ১৫০মিলি',399,599),('Rose Musk Perfume 50ml','রোজ মাস্ক পারফিউম ৫০মিলি',999,1399),('Royal Amber Attar 12ml','রয়্যাল অ্যাম্বার আতর ১২মিলি',799,1099)]),
 'Watch':dict(sz=[],cl=['Black','Silver','Gold','Brown'],items=[('Minimal Analog Watch','মিনিমাল অ্যানালগ ঘড়ি',1499,2199),('Sports Digital Watch','স্পোর্টস ডিজিটাল ঘড়ি',999,1499),('Leather Strap Classic Watch','লেদার স্ট্র্যাপ ক্লাসিক ঘড়ি',1899,2599),('Steel Chain Chronograph','স্টিল চেইন ক্রোনোগ্রাফ',2499,3299)]),
 'Shoes':dict(sz=['39','40','41','42','43'],cl=['Black','White','Brown'],items=[('Everyday Canvas Sneakers','এভরিডে ক্যানভাস স্নিকার্স',1199,1599),('Running Sports Shoes','রানিং স্পোর্টস শু',1799,2399),('Leather Formal Oxford','লেদার ফরমাল অক্সফোর্ড',2199,2999),('Casual Loafers','ক্যাজুয়াল লোফার',1499,1999)]),
 'Bag':dict(sz=[],cl=['Black','Brown','Navy','Grey'],items=[('Laptop Backpack 20L','ল্যাপটপ ব্যাকপ্যাক ২০লি',1199,1599),('Leather Messenger Bag','লেদার মেসেঞ্জার ব্যাগ',1699,2299),('Canvas Tote Bag','ক্যানভাস টোট ব্যাগ',499,699),('Waterproof Travel Duffel','ওয়াটারপ্রুফ ট্রাভেল ডাফেল',1599,2199)]),
 'Sunglasses':dict(sz=[],cl=['Black','Tortoise','Silver'],items=[('Polarized Aviator Sunglasses','পোলারাইজড এভিয়েটর সানগ্লাস',699,999),('Classic Wayfarer Sunglasses','ক্লাসিক ওয়েফেরার সানগ্লাস',599,899),('Round Metal Frame Sunglasses','রাউন্ড মেটাল ফ্রেম সানগ্লাস',649,949)])}
DESC={'T-Shirt':('Soft, breathable cotton with a clean cut that keeps its shape wash after wash. Easy to style for work, college or weekends.','নরম ও শ্বাস-প্রশ্বাসযোগ্য কটন, বারবার ধোয়ার পরও আকার ঠিক থাকে। অফিস, কলেজ বা ছুটির দিনে সহজেই পরা যায়।'),
'Hoodie':('Warm brushed fleece lining, durable stitching and a relaxed fit for cool evenings.','গরম ব্রাশড ফ্লিস লাইনিং, মজবুত সেলাই এবং শীতের সন্ধ্যার জন্য আরামদায়ক ফিট।'),
'Shirt':('Crisp, comfortable fabric with a tailored look that works from the office to dinner.','মসৃণ ও আরামদায়ক কাপড়, অফিস থেকে ডিনার পর্যন্ত মানানসই পরিপাটি লুক।'),
'Pant':('Stretch fabric with a comfortable waist and a sharp fit. Built for all-day wear.','স্ট্রেচ কাপড়, আরামদায়ক কোমর ও সুন্দর ফিট। সারা দিন পরার জন্য তৈরি।'),
'Cap':('Lightweight, adjustable and sun-smart. A simple finishing touch for any outfit.','হালকা, অ্যাডজাস্টেবল এবং রোদ থেকে সুরক্ষা। যেকোনো পোশাকের সাথে সহজ সংযোজন।'),
'Perfume':('Long-lasting fragrance with a balanced opening and a warm, memorable dry-down.','দীর্ঘস্থায়ী সুগন্ধ, সতেজ শুরু এবং উষ্ণ স্মরণীয় রেশ।'),
'Watch':('Reliable movement, scratch-resistant glass and a comfortable strap for daily wear.','নির্ভরযোগ্য মুভমেন্ট, স্ক্র্যাচ-প্রতিরোধী গ্লাস এবং প্রতিদিন পরার জন্য আরামদায়ক স্ট্র্যাপ।'),
'Shoes':('Cushioned insole, grippy outsole and breathable upper made for long walking days.','কুশনযুক্ত ইনসোল, গ্রিপি আউটসোল এবং দীর্ঘ হাঁটার জন্য শ্বাসপ্রশ্বাসযোগ্য আপার।'),
'Bag':('Strong stitching, smart compartments and padded straps that keep your essentials organised.','মজবুত সেলাই, গোছানো কম্পার্টমেন্ট ও প্যাডেড স্ট্র্যাপ, আপনার প্রয়োজনীয় জিনিস সুন্দরভাবে রাখে।'),
'Sunglasses':('UV400 protection with lightweight frames that stay comfortable all day.','UV400 সুরক্ষা এবং সারা দিন আরামদায়ক হালকা ফ্রেম।')}
SHOPS=['Urban Threads','Dhaka Style Hub','Nova Fashion','Prime Wear','Aroma House','Time Zone Watches','Step Up Shoes','Bag Bazar','Cap & Co','Trend Lane','Style Street BD','Fresh Fits','Royal Perfumes','Daily Wear','Urban Vibe']
vendors=[{'id':'V%03d'%(i+1),'shop_name':s} for i,s in enumerate(SHOPS)]
products=[]; n=0
for rnd in range(2):
    for ci,(c,cb) in enumerate(CATS):
        for (en,bn,lo,hi) in B[c]['items']:
            if rnd==1 and random.random()<.45: continue
            n+=1; sfx=(' - Limited Edition',' - লিমিটেড এডিশন') if rnd else ('','')
            price=lo+(rnd*60); price=int(round(price/10.0)*10-1)
            old=int(round(price*random.choice([1.2,1.25,1.3,1.4])/10)*10-1) if random.random()<.7 else 0
            d=DESC[c]
            products.append(dict(id='P%04d'%n,vendor_id=vendors[(ci*2+rnd+n)%15]['id'],name=en+sfx[0],name_bn=bn+sfx[1],category=c,price=price,old_price=old,sizes=B[c]['sz'],colors=random.sample(B[c]['cl'],min(len(B[c]['cl']),random.randint(2,len(B[c]['cl'])))) if B[c]['cl'] else [],stock=random.choice([0,3,4,12,25,40,60,80]) if random.random()<.1 else random.randint(8,90),images=[],description=en+'. '+d[0],description_bn=bn+'। '+d[1],rating=round(random.uniform(3.8,4.9),1),sold=random.randint(6,950),flash=False,status='active',created_at='2026-01-01T00:00:00.000Z'))
for p in random.sample([x for x in products if x['old_price'] and x['stock']>0],10): p['flash']=True
vm={v['id']:v['shop_name'] for v in vendors}
for p in products: p['vendor']=vm[p['vendor_id']]
cats=[dict(id='K%d'%(i+1),name=c,name_bn=b,image='') for i,(c,b) in enumerate(CATS)]
demo=dict(config=dict(DELIVERY_CHARGE=120,FREE_DELIVERY_MIN=2000,BKASH_NUMBER='01XXXXXXXXX',FIRST_ORDER_DISCOUNT=10,CONTACT_PHONE='+880 1XXX-XXXXXX',CONTACT_EMAIL='support@zurazu.com',CONTACT_ADDRESS='Dhaka, Bangladesh'),categories=cats,banners=[],vendors=vendors,products=products)
json.dump(demo,open('public/data/demo-catalog.json','w'),ensure_ascii=False,separators=(',',':'))
# Apps Script seed (compact: no vendor names, 30 products)
seed=dict(categories=[dict(name=c['name'],name_bn=c['name_bn']) for c in cats],products=[])
for p in products[::2][:30]:
    q={k:p[k] for k in ('name','name_bn','category','price','old_price','stock','description','description_bn','rating','sold')}
    q['sizes']=', '.join(p['sizes']); q['colors']=', '.join(p['colors']); q['flash']='TRUE' if p['flash'] else 'FALSE'; seed['products'].append(q)
tpl=open('apps-script/Code.template.gs').read()
open('apps-script/Code.gs','w').write(tpl.replace('__DEMO__',json.dumps(seed,ensure_ascii=False)))
# HTML pages
PAGES=[('index','home','pages'),('products','products','pages'),('categories','categories','pages'),('product','product','pages'),('cart','cart','pages'),('checkout','checkout','pages'),('top-sales','top','pages'),('about','about','pages'),('contact','contact','pages'),('privacy','privacy','pages'),
('register','register','user',0),('login','login','user',0),('account','account','user',0),('vendor-register','vendor-register','user',0),('vendor-login','vendor-login','user',0),('vendor-products','vendor-products','vendor'),('vendor-orders','vendor-orders','vendor'),('ceo-register','ceo-register','user',0),('ceo-login','ceo-login','user',0),('ceo-panel','ceo-panel','admin')]
DESCR='ZURAZU - a simple, trusted online marketplace. Shop fashion and lifestyle products with Cash On Delivery.'
NOINDEX={'checkout','account','vendor-register','vendor-login','vendor-products','vendor-orders','ceo-register','ceo-login','ceo-panel','register','login','cart'}
for pg in PAGES:
    f,key,mod=pg[:3]; cat=pg[3] if len(pg)>3 else 1
    scripts='<script src="/assets/js/i18n.js"></script><script src="/assets/js/core.js"></script>'
    if mod!='pages' and mod!='user': scripts+='<script src="/assets/js/pages-user.js"></script>' if False else ''
    scripts+='<script src="/assets/js/pages.js"></script>' if mod=='pages' else ''
    if mod=='user': scripts+='<script src="/assets/js/pages-user.js"></script>'
    if mod=='vendor': scripts+='<script src="/assets/js/pages-vendor.js"></script>'
    if mod=='admin': scripts+='<script src="/assets/js/pages-admin.js"></script>'
    if key=='checkout': pass
    html='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#000000">\n<title>ZURAZU</title><meta name="description" content="%s">%s\n<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/css/tailwind.css"></head>\n<body data-page="%s"%s class="bg-white text-ink antialiased">\n<div id="zh"></div><main id="page"></main><div id="zf"></div><div id="zm"></div>\n%s\n</body></html>\n'%(DESCR,'<meta name="robots" content="noindex">' if key in NOINDEX else '',key,'' if cat else ' data-catalog="0"',scripts)
    open('public/'+f+'.html','w').write(html)
open('public/404.html','w').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | ZURAZU</title><link rel="icon" href="/assets/img/favicon.svg"><link rel="stylesheet" href="/assets/css/tailwind.css"></head><body class="bg-black text-white min-h-screen flex flex-col items-center justify-center text-center p-6"><div class="logo text-brand text-5xl mb-4">ZURAZU</div><p class="mb-6">This page could not be found.</p><a href="/" class="btn btn-o">Back to Home</a></body></html>\n')
open('public/_headers','w').write("""/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
/assets/*
  Cache-Control: public, max-age=3600
""")
print(len(products),'demo products;',len(PAGES),'pages')
