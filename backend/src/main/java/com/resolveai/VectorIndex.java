package com.resolveai;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;
import java.util.*;

@Service
class VectorIndex {
    private final JdbcTemplate jdbc;
    private final ObjectProvider<EmbeddingModel> models;
    final boolean enabled;
    VectorIndex(JdbcTemplate jdbc,ObjectProvider<EmbeddingModel> models,@Value("${resolve.vector-enabled}") boolean enabled) {
        this.jdbc=jdbc; this.models=models; this.enabled=enabled;
    }
    @PostConstruct void initialize() {
        if(!enabled) return;
        jdbc.execute("CREATE EXTENSION IF NOT EXISTS vector");
        jdbc.execute("CREATE TABLE IF NOT EXISTS knowledge_vectors (doc_id bigint NOT NULL, part integer NOT NULL, embedding vector(1536) NOT NULL, PRIMARY KEY(doc_id,part))");
    }
    String literal(float[] vector) {
        if(vector.length!=1536) throw new IllegalArgumentException("Expected 1536 dimensions");
        StringJoiner j=new StringJoiner(",","[","]");
        for(float v:vector) { if(!Float.isFinite(v)) throw new IllegalArgumentException("Invalid vector"); j.add(Float.toString(v)); }
        return j.toString();
    }
    void index(KnowledgeDoc doc) {
        if(!enabled) return;
        List<String> vectors=new ArrayList<>();
        for(int i=0;i<doc.content.length();i+=1000) {
            String part=doc.title+"\n"+doc.content.substring(i,Math.min(i+1200,doc.content.length()));
            vectors.add(literal(models.getObject().embed(part)));
        }
        remove(doc.id);
        for(int i=0;i<vectors.size();i++)
            jdbc.update("INSERT INTO knowledge_vectors(doc_id,part,embedding) VALUES(?,?,CAST(? AS vector))",doc.id,i,vectors.get(i));
    }
    void remove(Long id) { if(enabled) jdbc.update("DELETE FROM knowledge_vectors WHERE doc_id=?",id); }
    List<Long> search(String query) {
        if(!enabled) return List.of();
        String v=literal(models.getObject().embed(query));
        return jdbc.queryForList("SELECT doc_id FROM knowledge_vectors GROUP BY doc_id ORDER BY min(embedding <=> CAST(? AS vector)) LIMIT 3",Long.class,v);
    }
}
