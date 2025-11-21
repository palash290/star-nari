import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
import { CommonService } from '../../services/common.service';
import { ZegoService } from '../../services/zego.service';
import { SocketService } from '../../services/socket.service';

@Component({
  selector: 'app-main',
  imports: [RouterOutlet, SidebarComponent, CommonModule, HeaderComponent],
  templateUrl: './main.component.html',
  styleUrl: './main.component.css'
})
export class MainComponent {

  isMenuActive = false;

  constructor(private service: CommonService, private zegoService: ZegoService, private socketService: SocketService) { }
  
  ngOnInit() {
    const roomID = "RANDOM_ROOM_" + Date.now();
    // this.service.post('doctor/isDocterOfflineOrOnline', { isOnline: 1 }).subscribe()
    const data = JSON.parse(localStorage.getItem('userInfo') || '{}');
    const appID = 2053147009;
    const callerUserID = '1';
    const doctorName = 'Test1';
    const callerUserName = 'user_123';
    const serverSecret = '205359b381271abda8f50b3496890876';
    this.zegoService.initializeZego(appID, serverSecret, callerUserID, doctorName);
    // this.socketService.connect(data.id);
  }


  openMenu(isMenuActive: any) {
    this.isMenuActive = !this.isMenuActive; // Update menu active state
  }

  closeMenu(isMenuActive: any) {
    this.isMenuActive = isMenuActive; // Update menu active state
  }

}
