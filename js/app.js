        // 心情等级到颜色的映射（黄色到蓝色渐变）
        const moodColors = [
            { level: 0, name: "非常开心", color: [255, 255, 0] },   // 黄色
            { level: 1, name: "很开心", color: [200, 255, 0] },
            { level: 2, name: "开心", color: [100, 255, 0] },
            { level: 3, name: "中性", color: [0, 255, 0] },        // 绿色
            { level: 4, name: "有点失落", color: [0, 200, 100] },
            { level: 5, name: "失落", color: [0, 100, 200] },
            { level: 6, name: "非常失落", color: [0, 0, 255] }     // 蓝色
        ];
        
        // 心情等级名称
        const moodNames = [
            "非常开心", "很开心", "开心", "中性", "有点失落", "失落", "非常失落"
        ];
        
        // 数据管理器
        class DataManager {
            constructor() {
                this.STORAGE_KEY = 'yanxin_mood_data';
                this.data = this.loadData();
            }
            
            loadData() {
                const dataStr = localStorage.getItem(this.STORAGE_KEY);
                if (dataStr) {
                    try {
                        const data = JSON.parse(dataStr);
                        // 确保数据结构完整
                        return {
                            registerDate: data.registerDate || new Date().toISOString().split('T')[0],
                            dailyRecords: data.dailyRecords || {},
                            dailyColors: data.dailyColors || {},
                            weeklyAverages: data.weeklyAverages || {},
                            monthlyAverages: data.monthlyAverages || {}
                        };
                    } catch (e) {
                        console.error("加载数据失败:", e);
                    }
                }
                
                // 返回默认数据结构
                return {
                    registerDate: new Date().toISOString().split('T')[0],
                    dailyRecords: {},
                    dailyColors: {},
                    weeklyAverages: {},
                    monthlyAverages: {}
                };
            }
            
            saveData() {
                try {
                    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
                } catch (e) {
                    console.error("保存数据失败:", e);
                }
            }
            
            getRegisterDate() {
                return this.data.registerDate;
            }
            
            getMoodColor(level) {
                return moodColors[level]?.color || [200, 200, 200];
            }
            
            getMoodName(level) {
                return moodNames[level] || "未知";
            }
            
            addRecord(moodLevel, feeling, timestamp = null) {
                const now = new Date();
                const dateKey = this.formatDate(now);
                const timeKey = timestamp || this.formatTime(now);
                
                // 创建新记录
                const record = {
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9), // 唯一ID
                    timestamp: timeKey,
                    moodLevel: moodLevel,
                    feeling: feeling || "没有记录具体感受",
                    color: this.getMoodColor(moodLevel)
                };
                
                // 添加到数据
                if (!this.data.dailyRecords[dateKey]) {
                    this.data.dailyRecords[dateKey] = [];
                }
                
                this.data.dailyRecords[dateKey].push(record);
                
                // 更新日颜色
                this.updateDailyColor(dateKey);
                
                // 更新统计
                this.updateStatistics(dateKey);
                
                // 保存数据
                this.saveData();
                
                return { dateKey, record };
            }
            
            updateRecord(dateKey, recordId, moodLevel, feeling) {
                if (!this.data.dailyRecords[dateKey]) {
                    return false;
                }
                
                const recordIndex = this.data.dailyRecords[dateKey].findIndex(r => r.id === recordId);
                if (recordIndex === -1) {
                    return false;
                }
                
                // 更新记录
                this.data.dailyRecords[dateKey][recordIndex].moodLevel = moodLevel;
                this.data.dailyRecords[dateKey][recordIndex].feeling = feeling;
                this.data.dailyRecords[dateKey][recordIndex].color = this.getMoodColor(moodLevel);
                
                // 更新日颜色
                this.updateDailyColor(dateKey);
                
                // 更新统计
                this.updateStatistics(dateKey);
                
                // 保存数据
                this.saveData();
                
                return true;
            }
            
            deleteRecord(dateKey, recordId) {
                if (!this.data.dailyRecords[dateKey]) {
                    return false;
                }
                
                const recordIndex = this.data.dailyRecords[dateKey].findIndex(r => r.id === recordId);
                if (recordIndex === -1) {
                    return false;
                }
                
                // 删除记录
                this.data.dailyRecords[dateKey].splice(recordIndex, 1);
                
                // 如果这天没有记录了，删除这个日期
                if (this.data.dailyRecords[dateKey].length === 0) {
                    delete this.data.dailyRecords[dateKey];
                    delete this.data.dailyColors[dateKey];
                } else {
                    // 否则更新日颜色
                    this.updateDailyColor(dateKey);
                }
                
                // 更新统计
                this.updateStatistics(dateKey);
                
                // 保存数据
                this.saveData();
                
                return true;
            }
            
            updateDailyColor(dateKey) {
                if (this.data.dailyRecords[dateKey]) {
                    const records = this.data.dailyRecords[dateKey];
                    if (records.length > 0) {
                        // 计算平均颜色
                        let totalR = 0, totalG = 0, totalB = 0;
                        records.forEach(record => {
                            totalR += record.color[0];
                            totalG += record.color[1];
                            totalB += record.color[2];
                        });
                        
                        const avgR = Math.round(totalR / records.length);
                        const avgG = Math.round(totalG / records.length);
                        const avgB = Math.round(totalB / records.length);
                        
                        this.data.dailyColors[dateKey] = [avgR, avgG, avgB];
                    }
                }
            }
            
            updateStatistics(dateKey) {
                try {
                    const date = this.parseDate(dateKey);
                    
                    // 更新周平均
                    const year = date.getFullYear();
                    const weekNum = this.getWeekNumber(date);
                    const weekKey = `${year}-W${weekNum.toString().padStart(2, '0')}`;
                    
                    // 获取本周所有日期
                    const weekDates = this.getWeekDates(date);
                    
                    const weekColors = [];
                    weekDates.forEach(d => {
                        const dKey = this.formatDate(d);
                        if (this.data.dailyColors[dKey]) {
                            weekColors.push(this.data.dailyColors[dKey]);
                        }
                    });
                    
                    if (weekColors.length > 0) {
                        const avgColor = this.calculateAverageColor(weekColors);
                        this.data.weeklyAverages[weekKey] = avgColor;
                    }
                    
                    // 更新月平均
                    const monthKey = `${year}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
                    const monthDates = this.getMonthDates(date);
                    
                    const monthColors = [];
                    monthDates.forEach(d => {
                        const dKey = this.formatDate(d);
                        if (this.data.dailyColors[dKey]) {
                            monthColors.push(this.data.dailyColors[dKey]);
                        }
                    });
                    
                    if (monthColors.length > 0) {
                        const avgColor = this.calculateAverageColor(monthColors);
                        this.data.monthlyAverages[monthKey] = avgColor;
                    }
                } catch (e) {
                    console.error("更新统计失败:", e);
                }
            }
            
            calculateAverageColor(colors) {
                let totalR = 0, totalG = 0, totalB = 0;
                colors.forEach(color => {
                    totalR += color[0];
                    totalG += color[1];
                    totalB += color[2];
                });
                
                return [
                    Math.round(totalR / colors.length),
                    Math.round(totalG / colors.length),
                    Math.round(totalB / colors.length)
                ];
            }
            
            getDailyRecords(dateKey) {
                return this.data.dailyRecords[dateKey] || [];
            }
            
            getDailyColor(dateKey) {
                return this.data.dailyColors[dateKey] || null;
            }
            
            getWeeklyAverage(year, weekNum) {
                const weekKey = `${year}-W${weekNum.toString().padStart(2, '0')}`;
                return this.data.weeklyAverages[weekKey] || null;
            }
            
            getMonthlyAverage(year, month) {
                const monthKey = `${year}-${month.toString().padStart(2, '0')}`;
                return this.data.monthlyAverages[monthKey] || null;
            }
            
            getAllDates() {
                return Object.keys(this.data.dailyColors);
            }
            
            getMonthData(year, month) {
                const daysInMonth = new Date(year, month, 0).getDate();
                const monthData = [];
                
                for (let day = 1; day <= daysInMonth; day++) {
                    const dateKey = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                    monthData.push(this.data.dailyColors[dateKey] || null);
                }
                
                return monthData;
            }
            
            getTotalRecords() {
                let total = 0;
                Object.values(this.data.dailyRecords).forEach(records => {
                    total += records.length;
                });
                return total;
            }
            
            getDaysWithRecords() {
                return Object.keys(this.data.dailyRecords).length;
            }
            
            // 工具方法
            formatDate(date) {
                const year = date.getFullYear();
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const day = date.getDate().toString().padStart(2, '0');
                return `${year}-${month}-${day}`;
            }
            
            formatTime(date) {
                const hours = date.getHours().toString().padStart(2, '0');
                const minutes = date.getMinutes().toString().padStart(2, '0');
                const seconds = date.getSeconds().toString().padStart(2, '0');
                return `${hours}:${minutes}:${seconds}`;
            }
            
            parseDate(dateStr) {
                const parts = dateStr.split('-');
                return new Date(parts[0], parts[1] - 1, parts[2]);
            }
            
            getWeekNumber(date) {
                const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
                const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
                return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
            }
            
            getWeekDates(date) {
                const dayOfWeek = date.getDay();
                const startDate = new Date(date);
                startDate.setDate(date.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
                
                const weekDates = [];
                for (let i = 0; i < 7; i++) {
                    const currentDate = new Date(startDate);
                    currentDate.setDate(startDate.getDate() + i);
                    weekDates.push(currentDate);
                }
                
                return weekDates;
            }
            
            getMonthDates(date) {
                const year = date.getFullYear();
                const month = date.getMonth();
                const firstDay = new Date(year, month, 1);
                const lastDay = new Date(year, month + 1, 0);
                
                const monthDates = [];
                const currentDate = new Date(firstDay);
                
                while (currentDate <= lastDay) {
                    monthDates.push(new Date(currentDate));
                    currentDate.setDate(currentDate.getDate() + 1);
                }
                
                return monthDates;
            }
            
            getTodayKey() {
                return this.formatDate(new Date());
            }
        }
        
        // 应用主类
        class MoodTrackerApp {
            constructor() {
                this.dataManager = new DataManager();
                this.currentDate = new Date();
                this.selectedDate = null;
                this.currentRecord = null; // 当前正在编辑/删除的记录
                this.editDialogHasChanges = false; // 标记编辑对话框是否有未保存的更改
                this.recordDialogHasChanges = false; // 标记记录对话框是否有未保存的更改
                
                // 滑动翻页相关变量
                this.swipe = {
                    startX: 0,
                    startY: 0,
                    isSwiping: false,
                    isHorizontal: false,
                    swipeThreshold: 50, // 滑动触发翻页的阈值（像素）
                    maxDrag: 100, // 最大拖动距离
                    lastSwipeHintTime: 0 // 上次显示滑动提示的时间
                };
                
                // 日历浏览范围
                this.browseStart = null;
                this.browseEnd = null;
                
                this.initElements();
                this.bindEvents();
                this.initApp();
            }
            
            initElements() {
                // 页面元素
                this.calendarPage = document.getElementById('calendar-page');
                this.detailPage = document.getElementById('detail-page');
                
                // 日历页面元素
                this.monthTitle = document.getElementById('month-title');
                this.calendarDays = document.getElementById('calendar-days');
                this.recordBtn = document.getElementById('record-btn');
                this.weeklyAverage = document.getElementById('weekly-average');
                this.monthlyAverage = document.getElementById('monthly-average');
                
                // 详情页面元素
                this.backBtn = document.getElementById('back-btn');
                this.detailDate = document.getElementById('detail-date');
                this.recordsList = document.getElementById('records-list');
                
                // 安卓边缘滑动元素
                this.edgeIndicator = document.querySelector('.edge-indicator');
                this.swipeBackHint = document.getElementById('swipe-back-hint');
                
                // 滑动翻页提示元素
                this.swipeLeftHint = document.getElementById('swipe-left-hint');
                this.swipeRightHint = document.getElementById('swipe-right-hint');
                this.leftEdgeLimit = document.getElementById('left-edge-limit');
                this.rightEdgeLimit = document.getElementById('right-edge-limit');
                
                // 自动保存提示元素
                this.autoSaveIndicator = document.getElementById('auto-save-indicator');
                
                // 记录对话框元素
                this.recordDialog = document.getElementById('record-dialog');
                this.colorPreview = document.getElementById('color-preview');
                this.moodSlider = document.getElementById('mood-slider');
                this.moodLevelText = document.getElementById('mood-level-text');
                this.moodLevelName = document.getElementById('mood-level-name');
                this.feelingInput = document.getElementById('feeling-input');
                this.cancelBtn = document.getElementById('cancel-btn');
                this.saveBtn = document.getElementById('save-btn');
                
                // 编辑对话框元素
                this.editDialog = document.getElementById('edit-dialog');
                this.editColorPreview = document.getElementById('edit-color-preview');
                this.editMoodSlider = document.getElementById('edit-mood-slider');
                this.editMoodLevelText = document.getElementById('edit-mood-level-text');
                this.editMoodLevelName = document.getElementById('edit-mood-level-name');
                this.editFeelingInput = document.getElementById('edit-feeling-input');
                this.editCancelBtn = document.getElementById('edit-cancel-btn');
                this.editSaveBtn = document.getElementById('edit-save-btn');
                
                // 确认删除对话框元素
                this.confirmDialog = document.getElementById('confirm-dialog');
                this.confirmCancelBtn = document.getElementById('confirm-cancel-btn');
                this.confirmDeleteBtn = document.getElementById('confirm-delete-btn');
                
                // 状态栏元素
                this.registerDate = document.getElementById('register-date');
                this.statsInfo = document.getElementById('stats-info');
            }
            
            bindEvents() {
                // 记录按钮
                this.recordBtn.addEventListener('click', () => this.showRecordDialog());
                
                // 返回按钮
                this.backBtn.addEventListener('click', () => this.showCalendar());
                
                // 记录对话框按钮
                this.cancelBtn.addEventListener('click', () => this.hideRecordDialog());
                this.saveBtn.addEventListener('click', () => this.saveRecord());
                
                // 编辑对话框按钮
                this.editCancelBtn.addEventListener('click', () => this.hideEditDialog());
                this.editSaveBtn.addEventListener('click', () => this.saveEditedRecord());
                
                // 确认删除对话框按钮
                this.confirmCancelBtn.addEventListener('click', () => this.hideConfirmDialog());
                this.confirmDeleteBtn.addEventListener('click', () => this.deleteRecord());
                
                // 心情滑块
                this.moodSlider.addEventListener('input', (e) => {
                    this.updateMoodPreview(e.target.value);
                    this.recordDialogHasChanges = true;
                });
                this.editMoodSlider.addEventListener('input', (e) => {
                    this.updateEditMoodPreview(e.target.value);
                    this.editDialogHasChanges = true;
                });
                
                // 感受输入框
                this.feelingInput.addEventListener('input', () => {
                    this.recordDialogHasChanges = true;
                });
                this.editFeelingInput.addEventListener('input', () => {
                    this.editDialogHasChanges = true;
                });
                
                // 点击对话框外部关闭
                this.recordDialog.addEventListener('click', (e) => {
                    if (e.target === this.recordDialog) {
                        // 点击外部区域，如果有更改则自动保存
                        if (this.recordDialogHasChanges) {
                            this.autoSaveRecord();
                        } else {
                            this.hideRecordDialog();
                        }
                    }
                });
                
                this.editDialog.addEventListener('click', (e) => {
                    if (e.target === this.editDialog) {
                        // 点击外部区域，如果有更改则自动保存
                        if (this.editDialogHasChanges && this.currentRecord) {
                            this.autoSaveEditedRecord();
                        } else {
                            this.hideEditDialog();
                        }
                    }
                });
                
                this.confirmDialog.addEventListener('click', (e) => {
                    if (e.target === this.confirmDialog) {
                        this.hideConfirmDialog();
                    }
                });
                
                // 安卓边缘滑动事件监听
                this.initEdgeSwipe();
                
                // 日历滑动翻页事件监听
                this.initCalendarSwipe();
            }
            
            calculateBrowseRange() {
                const registerDateStr = this.dataManager.getRegisterDate();
                const registerDate = this.dataManager.parseDate(registerDateStr);
                
                // 起始月份：注册月的前一个月
                this.browseStart = new Date(registerDate.getFullYear(), registerDate.getMonth() - 1, 1);
                
                // 结束月份：当前月份的后一个月
                const now = new Date();
                this.browseEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                
                // 更新边界提示显示
                this.updateEdgeLimits();
            }
            
            updateEdgeLimits() {
                const currentMonthStart = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
                const prevMonthDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1);
                const nextMonthDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1);
                
                // 显示或隐藏边界提示
                if (prevMonthDate < this.browseStart) {
                    this.leftEdgeLimit.style.display = 'block';
                } else {
                    this.leftEdgeLimit.style.display = 'none';
                }
                
                if (nextMonthDate > this.browseEnd) {
                    this.rightEdgeLimit.style.display = 'block';
                } else {
                    this.rightEdgeLimit.style.display = 'none';
                }
            }
            
            initCalendarSwipe() {
                // 为日历页面添加触摸事件监听
                this.calendarPage.addEventListener('touchstart', this.handleCalendarTouchStart.bind(this));
                this.calendarPage.addEventListener('touchmove', this.handleCalendarTouchMove.bind(this));
                this.calendarPage.addEventListener('touchend', this.handleCalendarTouchEnd.bind(this));
                
                // 为日历页面添加鼠标事件监听（桌面端测试）
                this.calendarPage.addEventListener('mousedown', this.handleCalendarMouseDown.bind(this));
                this.calendarPage.addEventListener('mousemove', this.handleCalendarMouseMove.bind(this));
                this.calendarPage.addEventListener('mouseup', this.handleCalendarMouseUp.bind(this));
                this.calendarPage.addEventListener('mouseleave', this.handleCalendarMouseLeave.bind(this));
            }
            
            handleCalendarTouchStart(e) {
                // 只有在日历页面激活时才处理滑动
                if (!this.calendarPage.classList.contains('active')) return;
                
                const touch = e.touches[0];
                this.swipe.startX = touch.clientX;
                this.swipe.startY = touch.clientY;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
                
                // 移除页面过渡效果以便平滑拖动
                this.calendarPage.style.transition = '';
            }
            
            handleCalendarTouchMove(e) {
                if (this.swipe.startX === 0 || !this.calendarPage.classList.contains('active')) return;
                
                const touch = e.touches[0];
                const deltaX = touch.clientX - this.swipe.startX;
                const deltaY = Math.abs(touch.clientY - this.swipe.startY);
                
                // 检查是否为水平滑动（防止垂直滚动干扰）
                if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > deltaY) {
                    this.swipe.isSwiping = true;
                    this.swipe.isHorizontal = true;
                    e.preventDefault(); // 防止页面滚动
                    
                    // 计算移动距离，限制在-maxDrag到maxDrag之间
                    const dragX = Math.max(-this.swipe.maxDrag, Math.min(deltaX, this.swipe.maxDrag));
                    
                    // 应用滑动效果
                    this.calendarPage.style.transform = `translateX(${dragX}px)`;
                    
                    // 更新月份标题动画
                    if (dragX > 0) {
                        this.monthTitle.classList.add('slide-right');
                        this.monthTitle.classList.remove('slide-left');
                    } else if (dragX < 0) {
                        this.monthTitle.classList.add('slide-left');
                        this.monthTitle.classList.remove('slide-right');
                    }
                    
                    // 显示滑动提示
                    if (Math.abs(dragX) > 30 && Date.now() - this.swipe.lastSwipeHintTime > 5000) {
                        this.showSwipeHint(deltaX > 0);
                        this.swipe.lastSwipeHintTime = Date.now();
                    }
                }
            }
            
            handleCalendarTouchEnd(e) {
                if (!this.swipe.isSwiping || !this.swipe.isHorizontal) {
                    this.resetCalendarSwipe();
                    return;
                }
                
                const touch = e.changedTouches[0];
                const deltaX = touch.clientX - this.swipe.startX;
                
                // 添加过渡效果
                this.calendarPage.style.transition = 'transform 0.3s ease';
                this.monthTitle.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
                
                // 如果滑动距离超过阈值，触发翻页
                if (Math.abs(deltaX) > this.swipe.swipeThreshold) {
                    if (deltaX > 0) {
                        // 向右滑动，查看上一月
                        this.prevMonth();
                    } else {
                        // 向左滑动，查看下一月
                        this.nextMonth();
                    }
                }
                
                // 重置位置
                this.resetCalendarPosition();
                this.resetCalendarSwipe();
            }
            
            handleCalendarMouseDown(e) {
                if (!this.calendarPage.classList.contains('active')) return;
                
                this.swipe.startX = e.clientX;
                this.swipe.startY = e.clientY;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
                this.calendarPage.style.transition = '';
            }
            
            handleCalendarMouseMove(e) {
                if (this.swipe.startX === 0 || !this.calendarPage.classList.contains('active')) return;
                
                const deltaX = e.clientX - this.swipe.startX;
                const deltaY = Math.abs(e.clientY - this.swipe.startY);
                
                if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > deltaY) {
                    this.swipe.isSwiping = true;
                    this.swipe.isHorizontal = true;
                    e.preventDefault();
                    
                    const dragX = Math.max(-this.swipe.maxDrag, Math.min(deltaX, this.swipe.maxDrag));
                    this.calendarPage.style.transform = `translateX(${dragX}px)`;
                    
                    if (dragX > 0) {
                        this.monthTitle.classList.add('slide-right');
                        this.monthTitle.classList.remove('slide-left');
                    } else if (dragX < 0) {
                        this.monthTitle.classList.add('slide-left');
                        this.monthTitle.classList.remove('slide-right');
                    }
                    
                    if (Math.abs(dragX) > 30 && Date.now() - this.swipe.lastSwipeHintTime > 5000) {
                        this.showSwipeHint(deltaX > 0);
                        this.swipe.lastSwipeHintTime = Date.now();
                    }
                }
            }
            
            handleCalendarMouseUp(e) {
                if (!this.swipe.isSwiping || !this.swipe.isHorizontal) {
                    this.resetCalendarSwipe();
                    return;
                }
                
                const deltaX = e.clientX - this.swipe.startX;
                this.calendarPage.style.transition = 'transform 0.3s ease';
                this.monthTitle.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
                
                if (Math.abs(deltaX) > this.swipe.swipeThreshold) {
                    if (deltaX > 0) {
                        this.prevMonth();
                    } else {
                        this.nextMonth();
                    }
                }
                
                this.resetCalendarPosition();
                this.resetCalendarSwipe();
            }
            
            handleCalendarMouseLeave(e) {
                if (this.swipe.isSwiping && this.swipe.isHorizontal) {
                    const deltaX = e.clientX - this.swipe.startX;
                    this.calendarPage.style.transition = 'transform 0.3s ease';
                    this.monthTitle.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
                    
                    if (Math.abs(deltaX) > this.swipe.swipeThreshold) {
                        if (deltaX > 0) {
                            this.prevMonth();
                        } else {
                            this.nextMonth();
                        }
                    }
                    
                    this.resetCalendarPosition();
                    this.resetCalendarSwipe();
                }
            }
            
            resetCalendarSwipe() {
                this.swipe.startX = 0;
                this.swipe.startY = 0;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
            }
            
            resetCalendarPosition() {
                this.calendarPage.style.transform = 'translateX(0)';
                this.monthTitle.classList.remove('slide-left', 'slide-right');
                
                // 移除过渡效果，准备下一次滑动
                setTimeout(() => {
                    this.calendarPage.style.transition = '';
                    this.monthTitle.style.transition = '';
                }, 300);
            }
            
            showSwipeHint(isRightSwipe) {
                if (isRightSwipe) {
                    this.swipeLeftHint.classList.add('show');
                    setTimeout(() => {
                        this.swipeLeftHint.classList.remove('show');
                    }, 1000);
                } else {
                    this.swipeRightHint.classList.add('show');
                    setTimeout(() => {
                        this.swipeRightHint.classList.remove('show');
                    }, 1000);
                }
            }
            
            initEdgeSwipe() {
                // 为详情页面添加触摸事件监听
                this.detailPage.addEventListener('touchstart', this.handleTouchStart.bind(this));
                this.detailPage.addEventListener('touchmove', this.handleTouchMove.bind(this));
                this.detailPage.addEventListener('touchend', this.handleTouchEnd.bind(this));
                
                // 为详情页面添加鼠标事件监听（桌面端测试）
                this.detailPage.addEventListener('mousedown', this.handleMouseDown.bind(this));
                this.detailPage.addEventListener('mousemove', this.handleMouseMove.bind(this));
                this.detailPage.addEventListener('mouseup', this.handleMouseUp.bind(this));
                this.detailPage.addEventListener('mouseleave', this.handleMouseLeave.bind(this));
            }
            
            handleTouchStart(e) {
                // 只有在详情页面激活时才处理边缘滑动
                if (!this.detailPage.classList.contains('active')) return;
                
                const touch = e.touches[0];
                this.swipe.startX = touch.clientX;
                this.swipe.startY = touch.clientY;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
                
                // 检查是否从屏幕左侧边缘开始
                if (this.swipe.startX <= 30) {
                    this.edgeIndicator.classList.add('active');
                }
            }
            
            handleTouchMove(e) {
                if (!this.detailPage.classList.contains('active')) return;
                
                const touch = e.touches[0];
                const deltaX = touch.clientX - this.swipe.startX;
                const deltaY = Math.abs(touch.clientY - this.swipe.startY);
                
                // 检查是否为水平滑动（防止垂直滚动干扰）
                if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > deltaY) {
                    this.swipe.isSwiping = true;
                    this.swipe.isHorizontal = true;
                    e.preventDefault(); // 防止页面滚动
                    
                    // 计算滑动距离，限制在0到屏幕宽度的50%之间
                    const maxSwipe = window.innerWidth * 0.5;
                    const swipeDistance = Math.max(0, Math.min(deltaX, maxSwipe));
                    
                    // 应用滑动效果
                    this.detailPage.style.transform = `translateX(${swipeDistance}px)`;
                    
                    // 更新边缘指示器透明度
                    const opacity = Math.min(swipeDistance / 100, 0.8);
                    this.edgeIndicator.style.opacity = opacity;
                    
                    // 显示滑动提示
                    if (swipeDistance > 30 && Date.now() - this.swipe.lastSwipeHintTime > 5000) {
                        this.showSwipeBackHint();
                        this.swipe.lastSwipeHintTime = Date.now();
                    }
                }
            }
            
            handleTouchEnd(e) {
                if (!this.swipe.isSwiping) {
                    this.resetEdgeSwipe();
                    return;
                }
                
                const touch = e.changedTouches[0];
                const deltaX = touch.clientX - this.swipe.startX;
                
                // 如果滑动距离超过阈值，触发返回
                if (deltaX > 50) {
                    this.performSwipeBack();
                } else {
                    // 否则返回原位置
                    this.detailPage.style.transition = 'transform 0.3s ease';
                    this.detailPage.style.transform = 'translateX(0)';
                    
                    // 移除过渡效果，准备下一次滑动
                    setTimeout(() => {
                        this.detailPage.style.transition = '';
                    }, 300);
                }
                
                this.resetEdgeSwipe();
            }
            
            handleMouseDown(e) {
                // 只有在详情页面激活时才处理边缘滑动
                if (!this.detailPage.classList.contains('active')) return;
                
                this.swipe.startX = e.clientX;
                this.swipe.startY = e.clientY;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
                
                // 检查是否从屏幕左侧边缘开始
                if (this.swipe.startX <= 30) {
                    this.edgeIndicator.classList.add('active');
                }
            }
            
            handleMouseMove(e) {
                if (!this.detailPage.classList.contains('active')) return;
                
                const deltaX = e.clientX - this.swipe.startX;
                const deltaY = Math.abs(e.clientY - this.swipe.startY);
                
                // 检查是否为水平滑动
                if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > deltaY) {
                    this.swipe.isSwiping = true;
                    this.swipe.isHorizontal = true;
                    e.preventDefault();
                    
                    // 计算滑动距离，限制在0到屏幕宽度的50%之间
                    const maxSwipe = window.innerWidth * 0.5;
                    const swipeDistance = Math.max(0, Math.min(deltaX, maxSwipe));
                    
                    // 应用滑动效果
                    this.detailPage.style.transform = `translateX(${swipeDistance}px)`;
                    
                    // 更新边缘指示器透明度
                    const opacity = Math.min(swipeDistance / 100, 0.8);
                    this.edgeIndicator.style.opacity = opacity;
                    
                    // 显示滑动提示
                    if (swipeDistance > 30 && Date.now() - this.swipe.lastSwipeHintTime > 5000) {
                        this.showSwipeBackHint();
                        this.swipe.lastSwipeHintTime = Date.now();
                    }
                }
            }
            
            handleMouseUp(e) {
                if (!this.swipe.isSwiping) {
                    this.resetEdgeSwipe();
                    return;
                }
                
                const deltaX = e.clientX - this.swipe.startX;
                
                // 如果滑动距离超过阈值，触发返回
                if (deltaX > 50) {
                    this.performSwipeBack();
                } else {
                    // 否则返回原位置
                    this.detailPage.style.transition = 'transform 0.3s ease';
                    this.detailPage.style.transform = 'translateX(0)';
                    
                    setTimeout(() => {
                        this.detailPage.style.transition = '';
                    }, 300);
                }
                
                this.resetEdgeSwipe();
            }
            
            handleMouseLeave(e) {
                if (this.swipe.isSwiping) {
                    const deltaX = e.clientX - this.swipe.startX;
                    
                    // 如果滑动距离超过阈值，触发返回
                    if (deltaX > 50) {
                        this.performSwipeBack();
                    } else {
                        // 否则返回原位置
                        this.detailPage.style.transition = 'transform 0.3s ease';
                        this.detailPage.style.transform = 'translateX(0)';
                        
                        setTimeout(() => {
                            this.detailPage.style.transition = '';
                        }, 300);
                    }
                    
                    this.resetEdgeSwipe();
                }
            }
            
            showSwipeBackHint() {
                this.swipeBackHint.classList.add('show');
                setTimeout(() => {
                    this.swipeBackHint.classList.remove('show');
                }, 2000);
            }
            
            resetEdgeSwipe() {
                this.swipe.startX = 0;
                this.swipe.startY = 0;
                this.swipe.isSwiping = false;
                this.swipe.isHorizontal = false;
                this.edgeIndicator.classList.remove('active');
                this.edgeIndicator.style.opacity = '0';
            }
            
            performSwipeBack() {
                // 添加滑动离开动画
                this.detailPage.style.transition = 'transform 0.3s ease';
                this.detailPage.style.transform = 'translateX(100%)';
                
                // 延迟执行返回操作，让动画完成
                setTimeout(() => {
                    this.showCalendar();
                    // 重置位置
                    this.detailPage.style.transform = 'translateX(0)';
                    this.detailPage.style.transition = '';
                }, 300);
                
                // 隐藏边缘指示器
                this.edgeIndicator.classList.remove('active');
            }
            
            initApp() {
                // 计算可浏览范围
                this.calculateBrowseRange();
                
                // 更新注册日期
                this.registerDate.textContent = `开始日期: ${this.dataManager.getRegisterDate()}`;
                
                // 更新统计信息
                this.updateStats();
                
                // 显示日历
                this.updateCalendar();
                
                // 首次进入时显示滑动提示
                setTimeout(() => {
                    this.showSwipeHint(false);
                    this.swipe.lastSwipeHintTime = Date.now();
                }, 1000);
            }
            
            updateCalendar() {
                const year = this.currentDate.getFullYear();
                const month = this.currentDate.getMonth() + 1;
                
                // 更新月份标题
                this.monthTitle.textContent = `${year}年${month}月`;
                
                // 生成日历
                this.generateCalendar(year, month);
                
                // 更新统计颜色
                this.updateStatsColors(year, month);
                
                // 更新边界提示
                this.updateEdgeLimits();
            }
            
            generateCalendar(year, month) {
                this.calendarDays.innerHTML = '';
                
                // 获取当月第一天和最后一天
                const firstDay = new Date(year, month - 1, 1);
                const lastDay = new Date(year, month, 0);
                
                // 获取当月第一天是周几 (0=周日, 1=周一, ..., 6=周六)
                let firstDayOfWeek = firstDay.getDay();
                // 转换为周一为第一天
                firstDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
                
                // 获取当月天数
                const daysInMonth = lastDay.getDate();
                
                // 获取当月数据
                const monthData = this.dataManager.getMonthData(year, month);
                
                // 添加上个月的空白格子
                for (let i = 0; i < firstDayOfWeek; i++) {
                    const emptyCell = document.createElement('div');
                    emptyCell.className = 'day-cell empty';
                    this.calendarDays.appendChild(emptyCell);
                }
                
                // 添加当月日期格子
                const todayKey = this.dataManager.getTodayKey();
                
                for (let day = 1; day <= daysInMonth; day++) {
                    const dayCell = document.createElement('div');
                    const dateKey = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                    
                    dayCell.textContent = day;
                    dayCell.className = 'day-cell';
                    
                    // 检查是否有记录
                    const dayColor = monthData[day - 1];
                    if (dayColor) {
                        dayCell.classList.add('has-record');
                        dayCell.style.backgroundColor = `rgb(${dayColor[0]}, ${dayColor[1]}, ${dayColor[2]})`;
                        
                        // 设置文字颜色以确保可读性
                        const brightness = (dayColor[0] * 299 + dayColor[1] * 587 + dayColor[2] * 114) / 1000;
                        dayCell.style.color = brightness > 128 ? '#000' : '#fff';
                    }
                    
                    // 如果是今天，高亮显示
                    if (dateKey === todayKey) {
                        dayCell.classList.add('today');
                    }
                    
                    // 添加点击事件
                    dayCell.addEventListener('click', () => this.showDateDetail(dateKey));
                    
                    this.calendarDays.appendChild(dayCell);
                }
                
                // 添加日历切换动画
                this.calendarDays.classList.remove('slide-in-left', 'slide-in-right');
                void this.calendarDays.offsetWidth; // 触发重绘
                this.calendarDays.classList.add('fade-in');
            }
            
            updateStatsColors(year, month) {
                // 获取周数和日期
                const now = new Date();
                const weekNum = this.dataManager.getWeekNumber(now);
                
                // 获取周平均颜色
                const weeklyColor = this.dataManager.getWeeklyAverage(year, weekNum);
                if (weeklyColor) {
                    this.weeklyAverage.style.backgroundColor = `rgb(${weeklyColor[0]}, ${weeklyColor[1]}, ${weeklyColor[2]})`;
                } else {
                    this.weeklyAverage.style.backgroundColor = '#f0f0f0';
                }
                
                // 获取月平均颜色
                const monthlyColor = this.dataManager.getMonthlyAverage(year, month);
                if (monthlyColor) {
                    this.monthlyAverage.style.backgroundColor = `rgb(${monthlyColor[0]}, ${monthlyColor[1]}, ${monthlyColor[2]})`;
                } else {
                    this.monthlyAverage.style.backgroundColor = '#f0f0f0';
                }
            }
            
            updateStats() {
                const totalRecords = this.dataManager.getTotalRecords();
                const daysWithRecords = this.dataManager.getDaysWithRecords();
                
                this.statsInfo.textContent = `${totalRecords}条记录`;
            }
            
            prevMonth() {
                const prevMonthDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1);
                // 如果目标月份不在可浏览范围内，则不执行
                if (prevMonthDate < this.browseStart) {
                    // 给用户一个提示
                    this.showMessage("已到达最早可浏览月份");
                    return;
                }
                this.currentDate = prevMonthDate;
                this.updateCalendar();
                
                // 添加动画效果
                this.calendarDays.classList.remove('fade-in');
                this.calendarDays.classList.add('slide-in-right');
            }
            
            nextMonth() {
                const nextMonthDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1);
                if (nextMonthDate > this.browseEnd) {
                    this.showMessage("已到达最晚可浏览月份");
                    return;
                }
                this.currentDate = nextMonthDate;
                this.updateCalendar();
                
                // 添加动画效果
                this.calendarDays.classList.remove('fade-in');
                this.calendarDays.classList.add('slide-in-left');
            }
            
            showDateDetail(dateKey) {
                this.selectedDate = dateKey;
                
                // 更新详情页面标题
                this.detailDate.textContent = dateKey;
                
                // 清空记录列表
                this.recordsList.innerHTML = '';
                
                // 获取该天的记录
                const records = this.dataManager.getDailyRecords(dateKey);
                
                if (records.length === 0) {
                    const noRecords = document.createElement('div');
                    noRecords.className = 'no-records';
                    noRecords.textContent = '这一天没有心情记录';
                    this.recordsList.appendChild(noRecords);
                } else {
                    // 添加记录卡片
                    records.forEach(record => {
                        const recordCardContainer = this.createRecordCard(record);
                        this.recordsList.appendChild(recordCardContainer);
                    });
                }
                
                // 切换到详情页面
                this.showPage('detail');
                
                // 首次进入详情页面时显示滑动提示
                if (Date.now() - this.swipe.lastSwipeHintTime > 10000) {
                    setTimeout(() => {
                        this.showSwipeBackHint();
                        this.swipe.lastSwipeHintTime = Date.now();
                    }, 500);
                }
            }
            
            createRecordCard(record) {
                const container = document.createElement('div');
                container.className = 'record-card-container fade-in';
                container.dataset.recordId = record.id;
                
                const moodName = this.dataManager.getMoodName(record.moodLevel);
                
                // 创建操作按钮
                const actions = document.createElement('div');
                actions.className = 'record-actions';
                
                const editBtn = document.createElement('button');
                editBtn.className = 'record-action edit';
                editBtn.innerHTML = '<i class="fas fa-edit"></i> 编辑';
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showEditDialog(record);
                });
                
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'record-action delete';
                deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i> 删除';
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showConfirmDialog(record);
                });
                
                actions.appendChild(editBtn);
                actions.appendChild(deleteBtn);
                
                // 创建记录卡片
                const card = document.createElement('div');
                card.className = 'record-card';
                
                card.innerHTML = `
                    <div class="record-header">
                        <div class="record-time">${record.timestamp}</div>
                        <div class="record-mood">${moodName}</div>
                    </div>
                    <div class="record-color" style="background-color: rgb(${record.color[0]}, ${record.color[1]}, ${record.color[2]})"></div>
                    <div class="record-feeling">${record.feeling}</div>
                `;
                
                container.appendChild(card);
                container.appendChild(actions);
                
                // 添加触摸事件支持滑动操作
                this.addSwipeEvents(container, card, actions);
                
                return container;
            }
            
            addSwipeEvents(container, card, actions) {
                let startX = 0;
                let currentX = 0;
                let isSwiping = false;
                let actionsWidth = 0;
                
                // 计算操作按钮的宽度
                const calculateActionsWidth = () => {
                    return actions.offsetWidth;
                };
                
                // 触摸开始
                card.addEventListener('touchstart', (e) => {
                    startX = e.touches[0].clientX;
                    currentX = startX;
                    isSwiping = false;
                    actionsWidth = calculateActionsWidth();
                    
                    // 移除过渡效果以便平滑拖动
                    card.style.transition = 'none';
                });
                
                // 触摸移动
                card.addEventListener('touchmove', (e) => {
                    if (!startX) return;
                    
                    currentX = e.touches[0].clientX;
                    const diffX = startX - currentX;
                    
                    // 如果横向移动超过10px，认为是滑动
                    if (Math.abs(diffX) > 10) {
                        isSwiping = true;
                    }
                    
                    if (isSwiping) {
                        e.preventDefault(); // 防止页面滚动
                        
                        // 计算移动距离，限制在0到actionsWidth之间
                        let translateX = Math.max(0, Math.min(diffX, actionsWidth));
                        
                        // 如果是向右滑动（显示操作按钮），限制移动距离
                        if (diffX < 0) {
                            translateX = Math.max(-actionsWidth, Math.min(diffX, 0));
                        }
                        
                        // 应用变换
                        card.style.transform = `translateX(${-translateX}px)`;
                    }
                });
                
                // 触摸结束
                card.addEventListener('touchend', () => {
                    card.style.transition = 'transform 0.3s ease';
                    
                    if (!isSwiping) {
                        // 如果没有滑动，恢复位置
                        card.style.transform = 'translateX(0)';
                        return;
                    }
                    
                    const diffX = startX - currentX;
                    const threshold = actionsWidth * 0.3; // 30%阈值
                    
                    if (diffX > threshold) {
                        // 向左滑动超过阈值，显示操作按钮
                        card.style.transform = `translateX(-${actionsWidth}px)`;
                    } else {
                        // 向右滑动或未达阈值，隐藏操作按钮
                        card.style.transform = 'translateX(0)';
                    }
                    
                    startX = 0;
                    currentX = 0;
                    isSwiping = false;
                });
                
                // 点击卡片其他区域时隐藏操作按钮
                card.addEventListener('click', (e) => {
                    // 只有当不是滑动操作时才触发
                    if (!isSwiping && card.style.transform && card.style.transform !== 'translateX(0px)') {
                        card.style.transition = 'transform 0.3s ease';
                        card.style.transform = 'translateX(0)';
                    }
                });
                
                // 鼠标事件支持（桌面端）
                card.addEventListener('mousedown', (e) => {
                    startX = e.clientX;
                    currentX = startX;
                    isSwiping = false;
                    actionsWidth = calculateActionsWidth();
                    card.style.transition = 'none';
                });
                
                card.addEventListener('mousemove', (e) => {
                    if (!startX) return;
                    
                    currentX = e.clientX;
                    const diffX = startX - currentX;
                    
                    if (Math.abs(diffX) > 10) {
                        isSwiping = true;
                    }
                    
                    if (isSwiping) {
                        e.preventDefault();
                        
                        let translateX = Math.max(0, Math.min(diffX, actionsWidth));
                        
                        if (diffX < 0) {
                            translateX = Math.max(-actionsWidth, Math.min(diffX, 0));
                        }
                        
                        card.style.transform = `translateX(${-translateX}px)`;
                    }
                });
                
                card.addEventListener('mouseup', () => {
                    card.style.transition = 'transform 0.3s ease';
                    
                    if (!isSwiping) {
                        card.style.transform = 'translateX(0)';
                        return;
                    }
                    
                    const diffX = startX - currentX;
                    const threshold = actionsWidth * 0.3;
                    
                    if (diffX > threshold) {
                        card.style.transform = `translateX(-${actionsWidth}px)`;
                    } else {
                        card.style.transform = 'translateX(0)';
                    }
                    
                    startX = 0;
                    currentX = 0;
                    isSwiping = false;
                });
                
                // 鼠标离开时结束拖动
                card.addEventListener('mouseleave', () => {
                    if (isSwiping) {
                        card.style.transition = 'transform 0.3s ease';
                        
                        const diffX = startX - currentX;
                        const threshold = actionsWidth * 0.3;
                        
                        if (diffX > threshold) {
                            card.style.transform = `translateX(-${actionsWidth}px)`;
                        } else {
                            card.style.transform = 'translateX(0)';
                        }
                        
                        startX = 0;
                        currentX = 0;
                        isSwiping = false;
                    }
                });
            }
            
            showPage(pageName) {
                // 隐藏所有页面
                this.calendarPage.classList.remove('active');
                this.detailPage.classList.remove('active');
                
                // 显示指定页面
                if (pageName === 'calendar') {
                    this.calendarPage.classList.add('active');
                    this.detailPage.style.transform = 'translateX(0)';
                } else if (pageName === 'detail') {
                    this.detailPage.classList.add('active');
                }
            }
            
            showCalendar() {
                this.showPage('calendar');
            }
            
            showRecordDialog() {
                // 重置对话框
                this.moodSlider.value = 3;
                this.feelingInput.value = '';
                this.updateMoodPreview(3);
                this.recordDialogHasChanges = false;
                
                // 显示对话框
                this.recordDialog.classList.add('active');
            }
            
            hideRecordDialog() {
                this.recordDialog.classList.remove('active');
                this.recordDialogHasChanges = false;
            }
            
            showEditDialog(record) {
                this.currentRecord = record;
                
                // 设置对话框值
                this.editMoodSlider.value = record.moodLevel;
                this.editFeelingInput.value = record.feeling;
                this.updateEditMoodPreview(record.moodLevel);
                this.editDialogHasChanges = false;
                
                // 显示对话框
                this.editDialog.classList.add('active');
            }
            
            hideEditDialog() {
                this.editDialog.classList.remove('active');
                this.currentRecord = null;
                this.editDialogHasChanges = false;
            }
            
            showConfirmDialog(record) {
                this.currentRecord = record;
                this.confirmDialog.classList.add('active');
            }
            
            hideConfirmDialog() {
                this.confirmDialog.classList.remove('active');
                this.currentRecord = null;
            }
            
            updateMoodPreview(level) {
                const moodLevel = parseInt(level);
                const moodColor = this.dataManager.getMoodColor(moodLevel);
                const moodName = this.dataManager.getMoodName(moodLevel);
                
                // 更新颜色预览
                this.colorPreview.style.backgroundColor = `rgb(${moodColor[0]}, ${moodColor[1]}, ${moodColor[2]})`;
                
                // 更新心情等级文本
                this.moodLevelText.textContent = moodName;
                this.moodLevelName.textContent = moodName;
            }
            
            updateEditMoodPreview(level) {
                const moodLevel = parseInt(level);
                const moodColor = this.dataManager.getMoodColor(moodLevel);
                const moodName = this.dataManager.getMoodName(moodLevel);
                
                // 更新颜色预览
                this.editColorPreview.style.backgroundColor = `rgb(${moodColor[0]}, ${moodColor[1]}, ${moodColor[2]})`;
                
                // 更新心情等级文本
                this.editMoodLevelText.textContent = moodName;
                this.editMoodLevelName.textContent = moodName;
            }
            
            autoSaveRecord() {
                const moodLevel = parseInt(this.moodSlider.value);
                const feeling = this.feelingInput.value.trim();
                
                if (feeling === '') {
                    // 如果感受为空，不自动保存
                    this.hideRecordDialog();
                    return;
                }
                
                // 保存记录
                const { dateKey } = this.dataManager.addRecord(moodLevel, feeling);
                
                // 关闭对话框
                this.hideRecordDialog();
                
                // 更新界面
                this.updateCalendar();
                this.updateStats();
                
                // 如果当前查看的正是今天，更新详情页面
                const todayKey = this.dataManager.getTodayKey();
                if (this.selectedDate === todayKey || (this.selectedDate === null && dateKey === todayKey)) {
                    this.showDateDetail(todayKey);
                }
                
                // 显示自动保存消息
                this.showAutoSaveMessage('心情记录已自动保存！');
            }
            
            saveRecord() {
                const moodLevel = parseInt(this.moodSlider.value);
                const feeling = this.feelingInput.value.trim();
                
                if (feeling === '') {
                    alert('请输入您的感受');
                    return;
                }
                
                // 保存记录
                const { dateKey } = this.dataManager.addRecord(moodLevel, feeling);
                
                // 关闭对话框
                this.hideRecordDialog();
                
                // 更新界面
                this.updateCalendar();
                this.updateStats();
                
                // 如果当前查看的正是今天，更新详情页面
                const todayKey = this.dataManager.getTodayKey();
                if (this.selectedDate === todayKey || (this.selectedDate === null && dateKey === todayKey)) {
                    this.showDateDetail(todayKey);
                }
                
                // 显示成功消息
                this.showMessage('心情记录已保存！');
            }
            
            autoSaveEditedRecord() {
                if (!this.currentRecord) return;
                
                const moodLevel = parseInt(this.editMoodSlider.value);
                const feeling = this.editFeelingInput.value.trim();
                
                if (feeling === '') {
                    // 如果感受为空，不自动保存
                    this.hideEditDialog();
                    return;
                }
                
                // 更新记录
                const success = this.dataManager.updateRecord(
                    this.selectedDate,
                    this.currentRecord.id,
                    moodLevel,
                    feeling
                );
                
                if (success) {
                    // 关闭对话框
                    this.hideEditDialog();
                    
                    // 更新界面
                    this.updateCalendar();
                    this.updateStats();
                    
                    // 重新加载详情页面
                    this.showDateDetail(this.selectedDate);
                    
                    // 显示自动保存消息
                    this.showAutoSaveMessage('记录已自动保存！');
                } else {
                    this.showMessage('自动保存记录失败！');
                }
            }
            
            saveEditedRecord() {
                if (!this.currentRecord) return;
                
                const moodLevel = parseInt(this.editMoodSlider.value);
                const feeling = this.editFeelingInput.value.trim();
                
                if (feeling === '') {
                    alert('请输入您的感受');
                    return;
                }
                
                // 更新记录
                const success = this.dataManager.updateRecord(
                    this.selectedDate,
                    this.currentRecord.id,
                    moodLevel,
                    feeling
                );
                
                if (success) {
                    // 关闭对话框
                    this.hideEditDialog();
                    
                    // 更新界面
                    this.updateCalendar();
                    this.updateStats();
                    
                    // 重新加载详情页面
                    this.showDateDetail(this.selectedDate);
                    
                    // 显示成功消息
                    this.showMessage('记录已更新！');
                } else {
                    this.showMessage('更新记录失败！');
                }
            }
            
            deleteRecord() {
                if (!this.currentRecord) return;
                
                // 删除记录
                const success = this.dataManager.deleteRecord(this.selectedDate, this.currentRecord.id);
                
                if (success) {
                    // 关闭对话框
                    this.hideConfirmDialog();
                    
                    // 更新界面
                    this.updateCalendar();
                    this.updateStats();
                    
                    // 重新加载详情页面
                    this.showDateDetail(this.selectedDate);
                    
                    // 显示成功消息
                    this.showMessage('记录已删除！');
                } else {
                    this.showMessage('删除记录失败！');
                }
            }
            
            showMessage(text) {
                // 创建消息元素
                const messageEl = document.createElement('div');
                messageEl.textContent = text;
                messageEl.style.cssText = `
                    position: fixed;
                    top: 20px;
                    left: 50%;
                    transform: translateX(-50%);
                    background-color: var(--primary-color);
                    color: white;
                    padding: 12px 24px;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
                    z-index: 1000;
                    font-weight: 600;
                    animation: fadeIn 0.3s ease-out;
                `;
                
                document.body.appendChild(messageEl);
                
                // 3秒后移除消息
                setTimeout(() => {
                    messageEl.style.opacity = '0';
                    messageEl.style.transform = 'translateX(-50%) translateY(-20px)';
                    messageEl.style.transition = 'opacity 0.3s, transform 0.3s';
                    
                    setTimeout(() => {
                        if (messageEl.parentNode) {
                            messageEl.parentNode.removeChild(messageEl);
                        }
                    }, 300);
                }, 3000);
            }
            
            showAutoSaveMessage(text) {
                this.autoSaveIndicator.textContent = text;
                this.autoSaveIndicator.classList.add('show');
                
                // 2秒后隐藏
                setTimeout(() => {
                    this.autoSaveIndicator.classList.remove('show');
                }, 2000);
            }
        }
        
        // 初始化应用
        document.addEventListener('DOMContentLoaded', () => {
            new MoodTrackerApp();
        });
