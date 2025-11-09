const fs = require('fs');
const path = require('path');


class Config {
  constructor() {
   
    this.configPath = path.join(__dirname, '../../data/config.json');
    
    
    this.defaults = {
      max_retries: 3,        
      backoff_base: 2,       
      worker_poll_interval: 1000  
    };
    
    this.config = this.load();
  }

  load() {
    try {
      
      if (fs.existsSync(this.configPath)) {
        
        const data = fs.readFileSync(this.configPath, 'utf8');
        return JSON.parse(data);
      } else {
       
        this.save(this.defaults);
        return this.defaults;
      }
    } catch (error) {
      console.error('Error loading config:', error.message);
      
      return this.defaults;
    }
  }

  save(newConfig) {
    try {
     
      const dataDir = path.dirname(this.configPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      
      fs.writeFileSync(
        this.configPath, 
        JSON.stringify(newConfig, null, 2), 
        'utf8'
      );
      
      this.config = newConfig;
    } catch (error) {
      console.error('Error saving config:', error.message);
      throw error;
    }
  }

  get(key) {
    return this.config[key];
  }

  set(key, value) {
   
    if (!(key in this.defaults)) {
      throw new Error(`Invalid config key: ${key}`);
    }

    this.config[key] = value;
    this.save(this.config);
  }

  
  getAll() {
    return { ...this.config };
  }

  
  reset() {
    this.save(this.defaults);
  }
}

module.exports = new Config();