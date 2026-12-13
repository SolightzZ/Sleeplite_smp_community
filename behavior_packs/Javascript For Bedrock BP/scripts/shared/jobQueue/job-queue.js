/**
 * Plain FIFO-ish list of jobs plus a rotating cursor, so a per-tick
 * processor can visit a few jobs per tick instead of restarting at 0.
 * `popJob` fills the hole with the last job (order does not matter here).
 */
export class JobQueue {
   constructor() {
      this.jobQueue = [];
      this.lastProcessedIndex = 0;
   }

   pushJob(job) {
      this.jobQueue.push(job);
   }

   popJob(idx) {
      const last = this.jobQueue.pop();
      if (idx < this.jobQueue.length) {
         this.jobQueue[idx] = last;
      }
   }

   getJob(idx) {
      return this.jobQueue[idx];
   }

   getJobQueueLength() {
      return this.jobQueue.length;
   }

   getLastProcessedIndex() {
      return this.lastProcessedIndex;
   }

   setLastProcessedIndex(idx) {
      this.lastProcessedIndex = idx;
   }

   incrementLastProcessedIndex() {
      this.lastProcessedIndex++;
   }
}
