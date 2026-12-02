import os, datetime
from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl
from sqlalchemy import create_engine, String, Text, DateTime, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session
import feedparser

DATABASE_URL=os.getenv("DATABASE_URL","sqlite:///./intel_studio.db")
connect_args={"check_same_thread":False} if DATABASE_URL.startswith("sqlite") else {}
engine=create_engine(DATABASE_URL,connect_args=connect_args,pool_pre_ping=True)
class Base(DeclarativeBase): pass
class Event(Base):
    __tablename__="events"
    id:Mapped[int]=mapped_column(primary_key=True)
    title:Mapped[str]=mapped_column(String(500))
    source:Mapped[str]=mapped_column(String(2000))
    summary:Mapped[str]=mapped_column(Text,default="")
    published:Mapped[str]=mapped_column(String(100),default="")
    created_at:Mapped[datetime.datetime]=mapped_column(DateTime,default=datetime.datetime.utcnow)
Base.metadata.create_all(engine)
app=FastAPI(title="Intelligence Studio API",version="1.0")
origins=os.getenv("CORS_ORIGINS","*").split(",")
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=False,allow_methods=["*"],allow_headers=["*"])
class FeedRequest(BaseModel):
    feeds:List[HttpUrl]
@app.get("/api/health")
def health():
    return {"ok":True,"service":"Intelligence Studio API","version":"1.0"}
@app.get("/api/events")
def events():
    with Session(engine) as db:
        rows=db.scalars(select(Event).order_by(Event.created_at.desc()).limit(500)).all()
        return [{"id":x.id,"title":x.title,"source":x.source,"summary":x.summary,"published":x.published} for x in rows]
@app.post("/api/feeds/sync")
def sync_feeds(body:FeedRequest):
    if len(body.feeds)>20: raise HTTPException(400,"حداکثر ۲۰ فید در هر درخواست")
    output=[]
    with Session(engine) as db:
        for url in body.feeds:
            parsed=feedparser.parse(str(url))
            if parsed.bozo and not parsed.entries: continue
            for item in parsed.entries[:100]:
                title=(item.get("title") or "").strip()
                link=(item.get("link") or str(url)).strip()
                if not title: continue
                summary=(item.get("summary") or item.get("description") or "")[:12000]
                published=item.get("published") or item.get("updated") or ""
                exists=db.scalar(select(Event).where(Event.title==title,Event.source==link))
                if not exists:
                    row=Event(title=title,source=link,summary=summary,published=published)
                    db.add(row)
                output.append({"title":title,"source":link,"summary":summary,"published":published,"place":"","category":"سایر"})
        db.commit()
    return {"items":output,"count":len(output),"note":"RSS content is unverified until reviewed."}
