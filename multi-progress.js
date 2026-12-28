// from https://gist.github.com/nuxlli/b425344b92ac1ff99c74
// with some modifications & additions

const Progress = require('progress');

const mockBar = {
  tick() {},
  terminate() {},
  update() {},
  render() {},
};

const mockInstance = {
  newBar() {
    return mockBar;
  },
  terminate() {},
  move() {},
  tick() {},
  update() {},
  isTTY: false,
};

module.exports = class MultiProgress {
  constructor(stream) {
    this.stream = stream || process.stderr;
    this.isTTY = this.stream.isTTY;

    if (!this.isTTY) {
      return mockInstance;
    }
    
    this.cursor = 0;
    this.bars = [];
    this.terminates = 0;
  
    return this;
  }

  newBar(schema, options) {
    options.stream = this.stream;
    var bar = new Progress(schema, options);
    this.bars.push(bar);
    var index = this.bars.length - 1;

    // alloc line
    this.move(index);
    this.stream.write('\n');
    this.cursor += 1;

    // replace original
    var self = this;
    bar.otick = bar.tick;
    bar.oterminate = bar.terminate;
    bar.oupdate = bar.update;
    bar.tick = function(value, options) {
      self.tick(index, value, options);
    };
    bar.terminate = function() {
      self.terminates += 1;
      if (self.terminates === self.bars.length) {
        self.terminate();
      }
    };
    bar.update = function(value, options){
      self.update(index, value, options);
    };

    return bar;
  }

  terminate() {
    this.move(this.bars.length);
    this.stream.clearLine();
    this.stream.cursorTo(0);
  }

  move(index) {
    this.stream.moveCursor(0, index - this.cursor);
    this.cursor = index;
  }

  draw(index, method, value, options) {
    const bar = this.bars[index];
    if (!bar) return;

    this.move(index);
    try {
      bar[method](value, options);
    } finally {
      if (this.cursor !== this.bars.length) {
        this.move(this.bars.length);
        this.stream.cursorTo(0);
      }
    }
  }

  tick(index, value, options) {
    this.draw(index, 'otick', value, options);
  }

  update(index, value, options) {
    this.draw(index, 'oupdate', value, options);
  }
}
