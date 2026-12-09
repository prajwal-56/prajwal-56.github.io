 <h2 style="color:#0081d1;"> letmein.py </h2>

> <span style="color:red; font-weight:bold; "> DISCALIMER </span><br>
> This blog explores how I kinda built a exploit - bypassing a network's captive portal and connecting to it. 
> This is not an official write-up and therefore I've deliberately avoided disclosing the actual parameters, and how I did managed to get it to work. So, I will be sensoring things that are too private which may or may not lead to something.
> it's obvious that you can figure what those are by yourself, I'm just doing it just for the sake of it.
> Although I'm aware that I'm sharing information that you with a bit of researching can led into DIY-ing yourself.
> I won't be responsible if you're misused this and get into trouble


## The Context
My \*\*\*\*\*\* has a public wifi - which also has a [captive portal](https://en.wikipedia.org/wiki/Captive_portal). 

So, inorder to sucessfully connect to the router or to get an internet access, You need the `passowrd/ID` - Which you type inside the captive portal and submit.

Every now and then, for some reason they change these `ID/password`

## When 
> I don't remember the exact date/time. But somewhere around summer of 2026.

I was on my _____. doing one of our lab session. 

The PC that I was on - has a inbuilt wifi interface. So, I decided to connect it to the _______ wifi *(the same wifi - which got the captive portal)* 

When we connect to the wifi from our phones - it opens up a web preview *(not as website on a browser)*. But when connected to the wifi on Desktops or PC, it opens up the captive portal as webpage on the default browser.

I slowly realised that this is just a website and entering the ID and connecting to wifi is just like other website on auth. 

So, i quickly installed **burp suite** on the PC and decide to take a look at the requests sending and recieving when we click the `submit` button after entering the ID. 

The cwp url looked like : 
```
http://cwp.####.####:8080/portal_xxxxxxxxxxxx.html?XXRequestUri=https://xxxxx.ac.in/
```

- cwp prolly means *Captive Web Portal*  

The url was the network's captive portal

Upon lurking for a bit, I got the payload request that's sent when we enter the actual password and hit `send`,
It looked something like : 
```
\*\*\*\*\*\*\=X&XXUserRealReqUrl=http%3A%2F%2Fwww.baidu.com&XXUserAuthPassword=qqqq
```

---
This is the payload which contains the password we entered along with some other parameters.
To be honest, I didn't even know what I reading or doing atp

I kept forwarding the same url after changing the `XXUserAuthPassword` - Because I only understood the part that this parameter is the one which contains the password/ID we enter in the website.

I've been doing that for a while. Nothing Happened. No surprises. Because this was literally equivalent to typing and sending values in text box in the webpage. Nothing intresting.

Then, I decided to take a look at other parts of the url. 
The one that looked Interesting was `\*\*\*\*\*\*\` 

## UserAuthMethod
`\*\*\*\*\*\*\` - Which gotta be the parameter that's responsible for deciding the level of privilege of the user who is trying to login. the parameter conatined a numerical value - So, the number has to mean something.

By default, this parameter hold the value `X` . 
So, by default when a user connects to the wifi and send the ID/Password from the captive portal, the userAuthMethod is `X`. 
I tweaked it and send the payload.
I changed the parameter from `X` to `0`

I thought `0` is probably meant for some admin or root users. 
I send the payload with `0` .
Nothing happened.

Tried it again. But this time the parameter was `1` 

i.e. , the payload was :

```
\*\*\*\*\*\*\=1&xxxxxxxxxxxxx=http%3A%2F%2Fwww.baidu.com&XXUserAuthPassword=WubbaLubbaDubDub
```

Nothing happened. 
After a few moment, the captive portal changed to my _______'s own website
<img src="blogs/attachments/shocked-anime.gif"/> 

and I was ==connected to Internet.==

---

## What happened after
I was genuinely surprised by the fact that I just found a vulnerability. I didn't even know what I was doing. Had no intention of harming or hacking my way into it. I was lurking and messing around with things. 

And then, out of the blue, This happened.

<img src="blogs/attachments/jim_tears_happy.png" width=450px>


idk what or how to feel.

I'm someone who immediately share anything if I discover, learn or built something new.

## I'm not a gatekeeper
I believe that ==Information and knowledge is not something that we should be gate-keeping.== <br>
Because, It's ugly. <br>
It feels like you're trying to create a sense of domination and self worth among others. I frigging hate that.

I'm not a fan of it. I'm not a fan of someone who does that either.

## I shared
I told my close friends about this. 
I told them ***"I bypassed the captive portal"***. I even showed them How i did it. but didn't care to explain too much - because idk how it worked in the first place either. Lol

## What Now
I Just figured that I can use this method 

> Connect to the wifi -> open burpsuite -> change the `authMethod` parameter -> forward the request

every time I wanna connect to the Wi-Fi without relying on the network admin or anyone for sharing the ID.

It lowk felt good ngl. Everytime I connect to the Wi-Fi by tampering the request. And see-ing it actually works.
Gave me a hit of dopamine. A kick in my brain. 

As someone who can't afford to pay his own internet bills, this was a blessing. 
So, I used this method for a while

Until I realized that =="This is Just a web request"== 

Before this, I spent a quite few time on [Web Scrapping](https://en.wikipedia.org/wiki/Web_scraping). I wrote mini scripts to scrape the quotes.toscrape.com and things like that. 

And I wondered - **What If I turned wrote a python script to send this tampered request**

---

## letmein.py
I wrote a python script *(with the help of ai. obv)* which basically establish a connection to the portal and then sends the tampered payload.

Basically an automation for what I was doing with the burp suite.

I named the script `letmein.py` felt kinda cool. You just run the script by `python letmein.py` and it just let you in
<img src="blogs/attachments/phone_giggle.png" width=250px>

I can run the script on my phone *(using termux)* as well.

## Why haven't I prepared a vulnerability report or a Write up about this?
1. idk how to prepare a report. I never prepared or reported any vulnerabilities either. This is the first time I'm discussing about this publicly.
2. Who doesn't like free wifi? 

## Anyone other than me using this?
I shared the script with few of my close friends. 
So, yea. few people uses it. 

tbh, It feels good to see people using something you've made. 

### Will I report this to the IT department?
Yes. And I will prepare a detailed write up about this too. 