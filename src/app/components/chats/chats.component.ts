import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { SocketService } from '../../services/socket.service';
import { CommonService } from '../../services/common.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzImageModule } from 'ng-zorro-antd/image';
import { ActivatedRoute, Router } from '@angular/router';
import { AutosizeModule } from 'ngx-autosize';
import { Subscription } from 'rxjs';
import { ZegoService } from '../../services/zego.service';

@Component({
  selector: 'app-chats',
  imports: [CommonModule, FormsModule, NzImageModule, AutosizeModule],
  templateUrl: './chats.component.html',
  styleUrl: './chats.component.css',
  providers: [DatePipe]
})
export class ChatsComponent {

  loading: boolean = false;
  originalChatList: any[] = [];
  chatList: any = [];
  activeChatId: any;
  allMessages: any = [];
  authorDetail: any;
  newParticipant: any;
  userId: any;
  @ViewChild('scrollMe') private scrollContainer!: ElementRef;

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop =
        this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }


  constructor(private socketService: SocketService, private zegoService: ZegoService, private apiService: CommonService, private datePipe: DatePipe, private toastService: NzMessageService, private route: ActivatedRoute, private router: Router) {
    this.userId = localStorage.getItem('nariId');
  }


  ngOnInit() {
    this.socketService.connect();
    this.route.queryParams.subscribe(params => {
      const ChatId = params['userId'];
      if (ChatId) {
        this.activeChatId = ChatId;
        this.getAllmessages(this.activeChatId);
      }
    });
    this.getAllChatList();
  }


  getAllmessages(chatId: any) {
    this.newMessage = '';
    this.activeChatId = chatId;
    this.socketService.socket.emit("join_chat", chatId);
    this.socketService.socket.emit("mark_as_read", this.activeChatId);

    this.socketService.chat_history(chatId).subscribe((messages) => {

      this.allMessages = messages || [];

      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { userId: null },
        queryParamsHandling: 'merge'
      });


      // this.chatList.map((c: any) =>
      //   c.id === chatId ? (c.unreadCount = 0) : c.unreadCount
      // );

      const chat = this.chatList.find((c: any) => c.chat_id === chatId);
      this.authorDetail = chat;

    });
    this.receiveMessage();
  }

  messageSub!: Subscription;

  receiveMessage() {
    this.messageSub = this.socketService.receiveMessage().subscribe((msg) => {
      const formattedMsg = {
        ...msg,
        isMine: false
      };

      this.allMessages = [...this.allMessages, formattedMsg];
      this.getAllChatList();
      // AUTO-SCROLL
      setTimeout(() => this.scrollToBottom(), 0);
    });
  }


  trackByMessage(index: number, item: any) {
    return item.message_id || index;
  }



  getAllChatList() {
    this.socketService.socket.emit("join_chat", this.activeChatId);
    this.socketService.socket.emit("mark_as_read", this.activeChatId);

    this.loading = true;

    this.socketService.chat_list().subscribe({
      next: (resp: any) => {
        this.loading = false;
        console.log("📦 Chat list received:", resp);

        this.originalChatList = resp || [];
        this.chatList = [...this.originalChatList];
      },
      error: (err) => {
        this.loading = false;
        console.error("❌ chat_list error:", err);
      }
    });
  }

  ngOnDestroy() {
    this.socketService.disconnect();
  }


  uploading: boolean = false;
  newMessage: string = '';
  files: any[] = [];
  previewFiles: { name: string; type: string; url: string }[] = [];

  sendMessage() {
    if (this.files.length > 0) {
      let formData = new FormData()
      if (this.files && this.files.length > 0) {
        for (let i = 0; i < this.files.length; i++) {
          formData.append('images', this.files[i]);
        }
      }
      this.uploading = true
      this.apiService.post('chat/upload', formData).subscribe((res: any) => {
        if (res.success) {
          this.sendNormalMsg(res.file_urls);
          setTimeout(() => {
            this.getAllmessages(this.activeChatId);
            this.uploading = false
          }, 100);
        } else {
          this.uploading = false
        }
      })
    } else {
      if (this.newMessage.trim().length == 0) {
        return
      }
      this.sendNormalMsg('');
      setTimeout(() => {
        this.getAllmessages(this.activeChatId);
        this.uploading = false
      }, 100);
    }
  };

  sendNormalMsg(filenames?: any) {
    const msg = {
      chat_id: this.activeChatId,
      message: this.newMessage?.trim(),
      sender_id: this.userId,
      file_urls: filenames && filenames.length > 0 ? filenames : null,
      file_type: "text"
    };
    this.socketService.sendMessage(msg).then(() => {
      this.allMessages.push(msg);
      setTimeout(() => {
        this.getAllmessages(this.activeChatId);
      }, 100);

    })
      .catch((error) => { });


    this.newMessage = '';
    this.files = [],
      this.previewFiles = []
  }

  onFileChange(event: any) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const maxFiles = 5;
      const selectedFiles = Array.from(input.files);
      if (selectedFiles.length > maxFiles) {
        this.toastService.error(`You can only select up to ${maxFiles} images.`);
        input.value = '';
        return;
      }

      Array.from(input.files).forEach((file) => {
        this.files.push(file);
        const reader = new FileReader();
        reader.onload = (e) => {
          this.previewFiles.push({
            name: file.name,
            type: file.type,
            url: e.target?.result as string,
          });
        };
        reader.readAsDataURL(file);
      });
    }
  }

  removeFile(fileToRemove: any): void {
    const index = this.previewFiles.indexOf(fileToRemove);
    if (index > -1) {
      this.previewFiles.splice(index, 1);
      this.files.splice(index, 1);
    }
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key == 'Enter' && this.newMessage.trim()) {
      this.sendMessage();
    }
  }

  formatDate(timestamp: Date) {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    if (timestamp > oneHourAgo) {
      return this.datePipe.transform(timestamp, 'shortTime');
    } else if (timestamp > oneDayAgo) {
      return this.datePipe.transform(timestamp, 'mediumTime');
    } else {
      return this.datePipe.transform(timestamp, 'medium');
    }
  }

  search(event: any) {
    const searchValue = event.target.value.trim().toLowerCase();

    if (searchValue) {
      this.chatList = this.originalChatList.filter(list =>
        list.chat_name.toLowerCase().includes(searchValue)
      );
    } else {
      this.chatList = [...this.originalChatList];
    }
  }

  show() {
    const chatBox = document.querySelector('.chatbox');
    if (chatBox) {
      chatBox.classList.add('showbox');
    }
  }

  closeChatBox() {
    this.activeChatId = null;
    this.allMessages = [];
    this.messageSub.unsubscribe();
    const chatBox = document.querySelector('.chatbox');
    if (chatBox) {
      chatBox.classList.remove('showbox');
    }
  }






  async startCall(chat_id: string) {
    const targetUser = {
      userID: chat_id, userName: 'Palash',
    };
    this.zegoService.sendCall(targetUser, chat_id);
  }


}
