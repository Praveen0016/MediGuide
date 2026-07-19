/**
 * Core queue management algorithms for sorting by triage priority and joined timestamp,
 * and estimating wait times for each patient relative to average consultation time.
 */

const PRIORITY_LIMITS = {
  'critical': 1,
  'emergency': 2,
  'normal': 3,
};

/**
 * Sorts active queue elements:
 * 1. Keeps 'serving' elements at the front of the list.
 * 2. Sorts 'waiting' elements by priority weight (Critical > Emergency > Normal).
 * 3. Sorts 'waiting' elements by joinedAt timestamp (FIFO within same priority).
 * 4. Puts 'skipped' elements at the end list.
 * 
 * @param {Array} queueArray - Array of active queue objects
 * @returns {Array} - The sorted queue array
 */
const sortQueue = (queueArray) => {
  const serving = queueArray.filter((item) => item.status === 'serving');
  const waiting = queueArray.filter((item) => item.status === 'waiting');
  const skipped = queueArray.filter((item) => item.status === 'skipped');

  waiting.sort((a, b) => {
    const weightA = PRIORITY_LIMITS[a.priority] || 3;
    const weightB = PRIORITY_LIMITS[b.priority] || 3;

    if (weightA !== weightB) {
      return weightA - weightB; // lower weight is higher priority
    }
    return new Date(a.joinedAt) - new Date(b.joinedAt);
  });

  return [...serving, ...waiting, ...skipped];
};

/**
 * Calculates Estimated Start Time (EST) for patients based on index and average duration.
 * 
 * @param {Array} queueArray - Sorted array of queue elements
 * @param {number} avgConsultationTimeMinutes - Average duration of one checkup
 * @returns {Array} - Queue array with populated estimatedStartTime fields
 */
const calculateEstimatedWaitTimes = (queueArray, avgConsultationTimeMinutes) => {
  let accumulatedTime = 0;
  const now = new Date();

  return queueArray.map((item) => {
    if (item.status === 'serving') {
      item.estimatedStartTime = now;
      // We assume serving takes half of the average checkup remaining time
      accumulatedTime += Math.max(5, Math.round(avgConsultationTimeMinutes / 2));
    } else if (item.status === 'waiting') {
      item.estimatedStartTime = new Date(now.getTime() + accumulatedTime * 60 * 1000);
      accumulatedTime += avgConsultationTimeMinutes;
    } else {
      item.estimatedStartTime = null;
    }
    return item;
  });
};

module.exports = {
  sortQueue,
  calculateEstimatedWaitTimes,
};
