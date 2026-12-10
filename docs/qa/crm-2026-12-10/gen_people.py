import json,random,datetime,sys
N=int(sys.argv[2]) if len(sys.argv)>2 else 100
rnd=random.Random(20261210)
FIRST=["Avery","Jordan","Maya","Elena","Marcus","Priya","Deshawn","Sofia","Ben","Talia","Noah","Imani","Caleb","Renee","Omari","Lena","Victor","Keisha","Grant","Nadia","Felix","Joy","Andre","Ruth","Simone","Isaac","Leah","Tariq","Hannah","Malik","Clara","Dion","Erin","Yusuf","Gloria","Quinn","Monique","Rafael","Tessa","Jalen","Bianca","Owen","Ayesha","Curtis","Lydia","Xavier","Naomi","Trent","Celeste","Kendrick","Paula","Reggie","Wren","Desiree","Hugo","Alana","Corey","Fatima","Leon","Brooke"]
LAST=["Hart","Ellis","Thompson","Okafor","Ramirez","Nair","Carter","Bishop","Coleman","Delgado","Fairbanks","Greer","Holloway","Ingram","Jennings","Kimura","Lowell","Mercer","Navarro","Osei","Pruitt","Quarles","Rhodes","Sutton","Tate","Underwood","Vance","Whitfield","Yates","Zamora","Abbott","Brennan","Calloway","Dorsey","Eastman","Ford","Gaines","Hollis","Irving","Jacobs","Kessler","Langston","Maddox","Nolan","Ortega","Peyton","Reyes","Sims","Thornton","Waller"]
CITIES=["Washington, DC","Silver Spring, MD","Arlington, VA","Hyattsville, MD","Alexandria, VA","Bowie, MD","Takoma Park, MD","Falls Church, VA"]
TAGS=["Customer","Lead","Vendor","Sponsor","Partner","Volunteer","VIP","Press"]
STATUS=["Active","Follow up","New lead","Waiting on them","Inactive"]
STATUS_W=[40,20,18,12,10]
OWNERS=["Omar","Ray","Mo"]
KINDS=["Call","Email","Text","Meeting","Note"]
NOTES={"Call":["Called about next steps, left a voicemail","Quick call, wants pricing in writing","Talked through the proposal, positive","Call about renewal timing","Returned their call, all set for now"],
 "Email":["Sent the one-page overview","Sent pricing and two dates","Replied with the signed form","Followed up on the open question","Sent the invoice copy they asked for"],
 "Text":["Texted a reminder for Thursday","Texted the link, they opened it","Quick text check-in","They texted back with a new date"],
 "Meeting":["Coffee meeting, wants a walkthrough","Site visit, took notes on needs","Video meeting with their team","Met at the event, exchanged cards"],
 "Note":["Prefers texts over email","Budget opens in the new year","Decision maker is their partner","Asked to be contacted after the 15th","Referred by an existing customer"]}
START=datetime.date(2025,12,1); TODAY=datetime.date(2026,12,10)
used=set(); people=[]
for i in range(N):
  while True:
    f,l=rnd.choice(FIRST),rnd.choice(LAST)
    if (f,l) not in used: used.add((f,l)); break
  created=START+datetime.timedelta(days=rnd.randint(0,330))
  k=rnd.randint(1,7); dates=sorted(created+datetime.timedelta(days=rnd.randint(0,(TODAY-created).days)) for _ in range(k))
  marks=[]
  for d in reversed(dates):
    kind=rnd.choice(KINDS); marks.append({"t":kind,"d":d.isoformat(),"n":rnd.choice(NOTES[kind]),"by":rnd.choice(OWNERS)})
  tags=rnd.sample(TAGS,rnd.choice([1,1,2,2,3]))
  status=rnd.choices(STATUS,STATUS_W)[0]
  people.append({"id":"p%03d"%(i+1),"name":f+" "+l,"email":(f+"."+l).lower()+"@example.com","phone":"(202) 555-0%03d"%(100+i),
    "city":rnd.choice(CITIES),"tags":tags,"status":status,"owner":rnd.choice(OWNERS),"created":created.isoformat(),"marks":marks})
out={"_about":"Internal test records for proofing the CRM module. Replace this whole file with a customer's real contacts; the page reads it as is.",
 "org":"Book of Business","today":TODAY.isoformat(),
 "features":{"crm":True,"reports":True,"search":True,"addNotes":True,"export":False},
 "people":people}
json.dump(out,open(sys.argv[1],'w'),indent=1,ensure_ascii=False)
print(len(people),'people')
